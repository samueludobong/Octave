import { File } from 'expo-file-system';
import { Image } from 'expo-image';

import { DEFAULT_COVER } from '@/data/default-covers';
import { getCoversFolder } from '@/data/library-storage';
import type { StoredTrack } from '@/data/tracks';
import { getGlowFromBlurhash } from '@/utils/glow';

/** Two colors from a saved cover, for the glow behind it. */
export async function getGlow(cover: File): Promise<StoredTrack['glow']> {
  const blurhash = await Image.generateBlurhashAsync(cover.uri, [1, 1]).catch(() => null);
  return blurhash ? getGlowFromBlurhash(blurhash) : DEFAULT_COVER.glow;
}

/** Copies a picture into the library as a song's new cover. Leaves the old one where it is. */
export async function addCover(id: string, picture: File) {
  // Named apart from the old one, which would otherwise keep showing from the image cache.
  const name = `${id}-${Date.now().toString(36)}${picture.extension.toLowerCase()}`;
  const file = new File(getCoversFolder(), name);
  await picture.copy(file);
  return { coverFile: name, glow: await getGlow(file) };
}
