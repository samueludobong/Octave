import {
  AudioContext,
  AudioManager,
  BiquadFilterNode,
  GainNode,
  decodeAudioData,
  type AudioBuffer,
  type AudioBufferSourceNode,
} from 'react-native-audio-api';

import { EQ_FREQUENCIES } from '@/constants/eq';

const POSITION_INTERVAL_MS = 250;
/** Short fades on every start and stop, so jumps don't click. */
const FADE_SECONDS = 0.015;
/** Leaves time for the fade before the output is switched off. */
const SUSPEND_DELAY_MS = 150;
/** Bands are about 1.3 octaves apart, and this makes each one meet its neighbours. */
const EQ_Q = 1.05;

type Loop = { start: number; end: number };

type Output = { context: AudioContext; input: GainNode; filters: BiquadFilterNode[] };

type Voice = { source: AudioBufferSourceNode; fader: GainNode };

/**
 * Plays one song at a time: song → pitch and tempo → fader → preamp → EQ bands → speakers.
 * Songs are decoded the first time they're played, not when they're picked.
 */
class AudioEngine {
  onPosition?: (seconds: number) => void;
  onEnded?: () => void;
  onError?: (error: unknown) => void;

  private output?: Output;
  private suspendTimer?: ReturnType<typeof setTimeout>;

  private uri: string | null = null;
  private buffer: AudioBuffer | null = null;
  private isLoading = false;
  private voice: Voice | null = null;
  private isPlaying = false;

  /** Position at `anchorTime` on the audio clock, or where to start from when silent. */
  private anchor = 0;
  private anchorTime = 0;

  private tempo = 1;
  private pitch = 0;
  private gains: readonly number[] = EQ_FREQUENCIES.map(() => 0);
  private loop: Loop | null = null;

  /** False while paused, and while a song is still loading. */
  get isSounding() {
    return this.voice !== null;
  }

  /** Seconds into the song, more up to date than the last `onPosition`. */
  get position() {
    if (!this.voice || !this.output || !this.buffer) return this.anchor;
    const elapsed = (this.output.context.currentTime - this.anchorTime) * this.tempo;
    const position = this.anchor + Math.max(elapsed, 0);
    if (this.loop && this.anchor < this.loop.end && position >= this.loop.end) {
      const { start, end } = this.loop;
      return start + ((position - end) % (end - start));
    }
    return Math.min(position, this.buffer.duration);
  }

  setSong(uri: string | null) {
    if (uri === this.uri) return;
    this.stopVoice();
    this.uri = uri;
    this.buffer = null;
    this.isLoading = false;
    this.anchor = 0;
    if (this.isPlaying) this.start();
  }

  play() {
    this.isPlaying = true;
    this.start();
  }

  pause() {
    this.isPlaying = false;
    this.stopVoice();
    clearTimeout(this.suspendTimer);
    // A running output keeps the app awake in the background even when it's silent.
    this.suspendTimer = setTimeout(() => {
      this.output?.context.suspend().catch(() => {});
    }, SUSPEND_DELAY_MS);
  }

  seek(seconds: number) {
    this.stopVoice();
    this.anchor = seconds;
    if (this.isPlaying) this.start();
  }

  setTempo(tempo: number) {
    this.moveAnchor(this.position);
    this.tempo = tempo;
    this.applySpeedAndPitch();
  }

  /** In semitones. */
  setPitch(pitch: number) {
    this.pitch = pitch;
    this.applySpeedAndPitch();
  }

  /** In dB, one per band. */
  setEq(gains: readonly number[]) {
    this.gains = gains;
    this.applyEq();
  }

  setLoop(loop: Loop | null) {
    this.moveAnchor(this.position);
    this.loop = loop;
    this.applyLoop();
  }

  private async start() {
    const { uri } = this;
    if (!uri || this.voice || this.isLoading) return;
    if (!this.buffer) {
      this.isLoading = true;
      try {
        const buffer = await decodeAudioData(uri, this.getOutput().context.sampleRate);
        if (uri !== this.uri) return;
        this.buffer = buffer;
      } catch (error) {
        if (uri === this.uri) this.onError?.(error);
        return;
      } finally {
        if (uri === this.uri) this.isLoading = false;
      }
    }
    // It may have been paused while loading.
    if (this.isPlaying && !this.voice) this.startVoice(this.buffer);
  }

  private startVoice(buffer: AudioBuffer) {
    const { context, input } = this.getOutput();
    clearTimeout(this.suspendTimer);
    AudioManager.setAudioSessionActivity(true).catch((error) => this.onError?.(error));

    const source = context.createBufferSource({ pitchCorrection: true });
    source.buffer = buffer;
    source.onpositionchangedInterval = POSITION_INTERVAL_MS;
    source.onpositionchanged = ({ value }) => {
      if (this.voice?.source !== source) return;
      this.moveAnchor(value);
      this.onPosition?.(value);
    };
    source.onended = () => {
      if (this.voice?.source !== source) return;
      this.voice = null;
      this.anchor = buffer.duration;
      this.onEnded?.();
    };

    const fader = context.createGain();
    fader.gain.setValueAtTime(0, context.currentTime);
    fader.gain.linearRampToValueAtTime(1, context.currentTime + FADE_SECONDS);
    source.connect(fader);
    fader.connect(input);

    this.voice = { source, fader };
    this.moveAnchor(this.anchor);
    this.applySpeedAndPitch();
    this.applyLoop();
    source.start(0, Math.min(this.anchor, buffer.duration));
  }

  private stopVoice() {
    if (!this.voice || !this.output) return;
    this.anchor = this.position;
    const { source, fader } = this.voice;
    this.voice = null;
    source.onended = null;
    source.onpositionchanged = null;
    const { currentTime } = this.output.context;
    fader.gain.cancelScheduledValues(currentTime);
    fader.gain.setValueAtTime(1, currentTime);
    fader.gain.linearRampToValueAtTime(0, currentTime + FADE_SECONDS);
    source.stop(currentTime + FADE_SECONDS);
  }

  private moveAnchor(seconds: number) {
    this.anchor = seconds;
    this.anchorTime = this.output?.context.currentTime ?? 0;
  }

  private applySpeedAndPitch() {
    if (!this.voice) return;
    let cents = this.pitch * 100;
    // The library skips pitch correction when speed and pitch multiply out to 1, such as half speed
    // an octave up, and would play the song unchanged. One cent off avoids that and can't be heard.
    const combined = this.tempo * 2 ** (cents / 1200);
    if (this.tempo !== 1 && Math.abs(combined - 1) < 0.0001) cents += 1;
    this.voice.source.playbackRate.value = this.tempo;
    this.voice.source.detune.value = cents;
  }

  private applyLoop() {
    if (!this.voice) return;
    const { source } = this.voice;
    if (this.loop) {
      source.loopStart = this.loop.start;
      source.loopEnd = this.loop.end;
    }
    source.loop = this.loop !== null;
  }

  private applyEq() {
    if (!this.output) return;
    const { input, filters } = this.output;
    filters.forEach((filter, band) => {
      filter.gain.value = this.gains[band];
    });
    // Turns the song down by the biggest boost, so boosted bands don't distort.
    input.gain.value = 10 ** (-Math.max(...this.gains, 0) / 20);
  }

  private getOutput() {
    if (this.output) return this.output;
    AudioManager.setSystemOptions({ ios: { category: 'playback' } });
    const context = new AudioContext({ latencyHint: 'playback' });
    const input = context.createGain();
    const lastBand = EQ_FREQUENCIES.length - 1;
    const filters = EQ_FREQUENCIES.map((frequency, band) => {
      const type = band === 0 ? 'lowshelf' : band === lastBand ? 'highshelf' : 'peaking';
      return new BiquadFilterNode(context, { type, frequency, Q: EQ_Q });
    });
    input.connect(filters[0]);
    filters.forEach((filter, band) => {
      filter.connect(band === lastBand ? context.destination : filters[band + 1]);
    });
    this.output = { context, input, filters };
    this.applyEq();
    return this.output;
  }
}

export const audioEngine = new AudioEngine();
