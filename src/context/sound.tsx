import { createContext, use, useEffect, useState, type ReactNode } from 'react';

import { audioEngine } from '@/audio/engine';

export const EQ_PRESETS = {
  Flat: [0, 0, 0, 0, 0, 0, 0],
  'Bass Boost': [8, 6, 3, 0, 0, 0, 0],
  Vocal: [-3, -2, 1, 4, 5, 2, 0],
  Treble: [0, 0, 0, 1, 3, 6, 8],
  Loudness: [6, 4, 0, -1, 1, 4, 6],
} as const satisfies Record<string, readonly number[]>;
export type EqPreset = keyof typeof EQ_PRESETS;

type Sound = {
  /** Playback speed multiplier, 1 is normal. */
  tempo: number;
  /** Pitch shift in semitones, 0 is normal. */
  pitch: number;
  /** Gain in dB for each of EQ_FREQUENCIES. */
  eq: readonly number[];
  setTempo: (tempo: number) => void;
  setPitch: (pitch: number) => void;
  setEqBand: (band: number, gain: number) => void;
  applyEqPreset: (preset: EqPreset) => void;
  /** Plays at normal tempo and pitch, whatever they're set to, until the returned function is called. */
  holdOriginal: () => () => void;
};

const SoundContext = createContext<Sound | null>(null);

export function SoundProvider({ children }: { children: ReactNode }) {
  const [chosenTempo, setTempo] = useState(1);
  const [chosenPitch, setPitch] = useState(0);
  /** How many screens need to hear the song as it was recorded. */
  const [holds, setHolds] = useState(0);
  const [eq, setEq] = useState<readonly number[]>(EQ_PRESETS.Flat);

  const tempo = holds > 0 ? 1 : chosenTempo;
  const pitch = holds > 0 ? 0 : chosenPitch;

  useEffect(() => audioEngine.setTempo(tempo), [tempo]);
  useEffect(() => audioEngine.setPitch(pitch), [pitch]);
  useEffect(() => audioEngine.setEq(eq), [eq]);

  const sound: Sound = {
    tempo,
    pitch,
    eq,
    setTempo,
    setPitch,
    setEqBand: (band, gain) =>
      setEq((gains) => gains.map((current, index) => (index === band ? gain : current))),
    applyEqPreset: (preset) => setEq(EQ_PRESETS[preset]),
    holdOriginal: () => {
      setHolds((count) => count + 1);
      return () => setHolds((count) => count - 1);
    },
  };

  return <SoundContext value={sound}>{children}</SoundContext>;
}

export function useSound() {
  const sound = use(SoundContext);
  if (!sound) throw new Error('useSound must be used inside SoundProvider');
  return sound;
}
