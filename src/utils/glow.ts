const BASE83 =
  '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz#$%*+,-.:;=?@[]^_{|}~';

function toHsl(r: number, g: number, b: number) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lightness = (max + min) / 2;
  const range = max - min;
  if (range === 0) return { hue: 0, saturation: 0, lightness };
  const saturation = range / (1 - Math.abs(2 * lightness - 1));
  let hue = 0;
  if (max === r) hue = ((g - b) / range + 6) % 6;
  else if (max === g) hue = (b - r) / range + 2;
  else hue = (r - g) / range + 4;
  return { hue: hue * 60, saturation, lightness };
}

function toHex(hue: number, saturation: number, lightness: number) {
  const channel = (n: number) => {
    const k = (n + hue / 30) % 12;
    const value =
      lightness -
      saturation * Math.min(lightness, 1 - lightness) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(value * 255).toString(16).padStart(2, '0');
  };
  return `#${channel(0)}${channel(8)}${channel(4)}`;
}

/** Two glow colors from a cover's average color, which a blurhash stores in characters 2 to 5. */
export function getGlowFromBlurhash(blurhash: string): [string, string] {
  let average = 0;
  for (const char of blurhash.slice(2, 6)) average = average * 83 + BASE83.indexOf(char);
  const { hue, saturation, lightness } = toHsl(
    (average >> 16) / 255,
    ((average >> 8) & 255) / 255,
    (average & 255) / 255
  );
  // Averages come out muddy, so lift the color unless the cover really is grey.
  const vivid = saturation < 0.08 ? saturation : Math.min(Math.max(saturation * 1.5, 0.4), 0.8);
  return [
    toHex(hue, vivid, Math.min(Math.max(lightness, 0.38), 0.55)),
    toHex((hue + 25) % 360, vivid, 0.3),
  ];
}
