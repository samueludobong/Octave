import { requireNativeView, requireOptionalNativeModule } from 'expo';
import type { Ref } from 'react';
import type { ViewProps } from 'react-native';

type SplitResult = {
  /** Size of the picture, or 0 if the file only has sound. */
  width: number;
  height: number;
  hasCover: boolean;
};

type OctaveVideoModule = {
  /** Writes the video's sound to an M4A file and a still from it to a JPEG. */
  splitVideo(videoUri: string, audioUri: string, coverUri: string): Promise<SplitResult>;
};

/** Null on Android and web, where videos aren't supported yet. */
export const OctaveVideo = requireOptionalNativeModule<OctaveVideoModule>('OctaveVideo');

export type VideoPictureRef = {
  /** Tells the picture where the song is. Call it several times a second. */
  follow(position: number, tempo: number, isPlaying: boolean): Promise<void>;
};

type VideoPictureProps = ViewProps & {
  ref?: Ref<VideoPictureRef>;
  source: string;
  /** The first frame is showing. */
  onReady?: () => void;
};

export const VideoPicture = OctaveVideo
  ? requireNativeView<VideoPictureProps>('OctaveVideo')
  : () => null;
