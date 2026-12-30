import { File, Paths } from 'expo-file-system';

const getFile = () => new File(Paths.document, 'video-lyrics.txt');

function readSaved() {
  try {
    const file = getFile();
    return file.exists ? file.textSync() !== 'off' : true;
  } catch {
    return true;
  }
}

let isOn = readSaved();
const listeners = new Set<() => void>();

/** Whether full-screen videos show the line being sung. */
export const readVideoLyrics = () => isOn;

export function subscribeToVideoLyrics(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function setVideoLyrics(value: boolean) {
  isOn = value;
  listeners.forEach((listener) => listener());
  try {
    getFile().writeSync(value ? 'on' : 'off');
  } catch (error) {
    // Losing this only means the next launch goes back to the previous choice.
    console.warn('Could not save whether videos show lyrics', error);
  }
}
