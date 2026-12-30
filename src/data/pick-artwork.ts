import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { launchImageLibraryAsync } from 'expo-image-picker';

export type ArtworkSource = 'photos' | 'files';

/** Side of a saved cover, in pixels. Sharp at the largest size the app shows them. */
const COVER_SIZE = 1200;
/** Photos can be huge, so they're shrunk to this while loading. Leaves enough to crop. */
const LOAD_SIZE = 2400;

async function pickPicture(source: ArtworkSource) {
  if (source === 'photos') {
    const picked = await launchImageLibraryAsync({ mediaTypes: ['images'] });
    return picked.canceled ? null : picked.assets[0].uri;
  }
  const picked = await File.pickFileAsync({ mimeTypes: ['image/*'] });
  return picked.canceled ? null : picked.result.uri;
}

/** Lets the user pick a picture and cuts its middle out as a square. Null when nothing was picked. */
export async function pickArtwork(source: ArtworkSource) {
  const uri = await pickPicture(source);
  if (!uri) return null;

  const picture = await ImageManipulator.manipulate(uri, {
    maxWidth: LOAD_SIZE,
    maxHeight: LOAD_SIZE,
  }).renderAsync();
  const { width, height } = picture;
  const shortSide = Math.min(width, height);
  const side = Math.min(shortSide, COVER_SIZE);
  const size = {
    width: Math.round((width * side) / shortSide),
    height: Math.round((height * side) / shortSide),
  };
  const square = ImageManipulator.manipulate(picture)
    // Has to come first, whatever the size. iPhone photos shrunk while loading only become a new
    // picture once they're redrawn, and until then they're cropped at their original size.
    .resize(size)
    .crop({
      originX: Math.floor((size.width - side) / 2),
      originY: Math.floor((size.height - side) / 2),
      width: side,
      height: side,
    });

  const cover = await square.renderAsync();
  const saved = await cover.saveAsync({ format: SaveFormat.JPEG, compress: 0.9 });
  return new File(saved.uri);
}
