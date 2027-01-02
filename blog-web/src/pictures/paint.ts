import sharp from "sharp";

/** The colors of dawn, from the darkest to the lightest. */
const DAWN = [
  "#120726",
  "#1d1238",
  "#341576",
  "#7d4cc4",
  "#c0439f",
  "#ff5c9f",
  "#ff9a5c",
  "#ffd447",
  "#fff3dc",
].map((color) => [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16)));

/** Which pixels of a small square turn lighter first, so two colors side by side look like one between them. */
const ORDER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

/** How many neighbors share a mix of two colors. Below 1 the grounds of a picture stay calm. */
const SPREAD = 0.9;

/** The darkest and the lightest part of a picture that are left out when its contrast is stretched. */
const CUT = 0.01;

export interface Look {
  width: number;
  /** Follows from the picture itself when it is not given. */
  height?: number;
  /** Shows only the middle, so many times larger. */
  zoom?: number;
  /** Swaps light and dark, for a drawing on a white ground. */
  invert?: boolean;
}

/** How light each pixel of ORIGINAL is, from 0 to 255, after it was cut to the size of LOOK. */
async function readLight(original: Buffer, { width, height, zoom = 1, invert = false }: Look) {
  const picture = sharp(original).rotate().flatten({ background: "#ffffff" });
  const { width: fullWidth, height: fullHeight } = await sharp(original).metadata();

  if (zoom > 1) {
    const wide = Math.round(fullWidth / zoom);
    const high = Math.round(fullHeight / zoom);

    picture.extract({
      left: Math.floor((fullWidth - wide) / 2),
      top: Math.floor((fullHeight - high) / 2),
      width: wide,
      height: high,
    });
  }

  const { data, info } = await picture
    .toColorspace("srgb")
    .removeAlpha()
    .resize(width, height ?? null, { fit: "cover", kernel: "lanczos3" })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const light = new Uint8Array(info.width * info.height);

  for (let at = 0; at < light.length; at += 1) {
    const from = at * info.channels;
    const value = data[from]! * 0.299 + data[from + 1]! * 0.587 + data[from + 2]! * 0.114;

    light[at] = Math.round(invert ? 255 - value : value);
  }

  return { light, width: info.width, height: info.height };
}

/** The values that become black and white, so that every picture uses all colors. */
export function rangeOf(light: Uint8Array): [number, number] {
  const sorted = light.toSorted();
  const cut = Math.floor(light.length * CUT);

  return [sorted[cut]!, sorted[light.length - 1 - cut]!];
}

/** Which color of dawn a pixel at X and Y gets that is so LIGHT, from 0 to 1. */
export function shadeAt(x: number, y: number, light: number): number {
  const turn = (ORDER[y % 4]![x % 4]! / 16 - 0.47) * SPREAD;
  const shade = Math.round(light * (DAWN.length - 1) + turn);

  return Math.min(DAWN.length - 1, Math.max(0, shade));
}

/** Repaints ORIGINAL in the colors of dawn, and returns it as a PNG file. */
export async function paint(original: Buffer, look: Look): Promise<Buffer> {
  const { light, width, height } = await readLight(original, look);
  const [dark, bright] = rangeOf(light);
  const pixels = Buffer.alloc(light.length * 3);

  light.forEach((value, at) => {
    const part = Math.min(1, Math.max(0, (value - dark) / Math.max(1, bright - dark)));

    pixels.set(DAWN[shadeAt(at % width, Math.floor(at / width), part)]!, at * 3);
  });

  return sharp(pixels, { raw: { width, height, channels: 3 } })
    .png({ palette: true, colours: DAWN.length, dither: 0 })
    .toBuffer();
}
