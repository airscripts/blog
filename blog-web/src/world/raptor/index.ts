import type { Point } from "../shapes";
import { stamp } from "../stamp";
import { body, type Pose } from "./body";
import { DARKEST, type Part } from "./parts";
import { EMPTY, LINE, palette, skinOf, toneOf } from "./skins";

export type { Pose } from "./body";
export type { Foot } from "./leg";

/** The stage on which the raptor is described, with room around it for tail, claws, and feathers. */
const WIDTH = 104;
const HEIGHT = 66;
const ROOM = 40;

/** Where its feet stand on that stage. */
const FEET = 62;
const MIDDLE = WIDTH / 2;

interface Look {
  /** Whether it looks to the left. */
  flip?: boolean;
  /** From 0, day, to 1, night. */
  night?: number;
}

interface Picture {
  width: number;
  height: number;
  inks: Int8Array;
  /** The number of the part that is on top, from 1, or 0 for nothing. */
  tops: Uint8Array;
  /** The first and the last column and row that hold something. */
  area: Area;
}

interface Area {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Fills one cell for each pixel, SCALE cells for each unit of the stage. */
function rasterize(parts: readonly Part[], scale: number): Picture {
  const width = Math.ceil((WIDTH + ROOM * 2) * scale);
  const height = Math.ceil((HEIGHT + ROOM) * scale);
  const inks = new Int8Array(width * height).fill(EMPTY);
  const tops = new Uint8Array(width * height);
  const area: Area = { left: width, top: height, right: 0, bottom: 0 };

  // From the front to the back, so that nobody reads what is hidden anyway.
  for (let index = parts.length - 1; index >= 0; index -= 1) {
    const part = parts[index]!;

    const [left, top, right, bottom] = part.box.map((side) => (side + ROOM) * scale) as [
      number,
      number,
      number,
      number,
    ];

    const lastX = Math.min(width - 2, Math.ceil(right));
    const lastY = Math.min(height - 2, Math.ceil(bottom));

    const firstX = Math.max(1, Math.floor(left));
    const firstY = Math.max(1, Math.floor(top));

    area.left = Math.min(area.left, firstX);
    area.top = Math.min(area.top, firstY);
    area.right = Math.max(area.right, lastX);
    area.bottom = Math.max(area.bottom, lastY);

    for (let y = firstY; y <= lastY; y += 1) {
      for (let x = firstX; x <= lastX; x += 1) {
        if (tops[y * width + x]) continue;

        const dither = ((x + y) & 1) - 0.5;
        const inked = part.inkAt((x + 0.5) / scale - ROOM, (y + 0.5) / scale - ROOM, dither);

        if (inked === EMPTY) continue;

        inks[y * width + x] = inked;
        tops[y * width + x] = index + 1;
      }
    }
  }

  return { width, height, inks, tops, area };
}

/** Turns inks into colors, with the shadows, the lit edge, and the outline that need neighbors. */
function paint(
  picture: Picture,
  parts: readonly Part[],
  scale: number,
  colors: Uint32Array,
  flip: boolean,
): ImageData {
  const { width, height, inks, tops, area } = picture;
  const image = new ImageData(width, height);
  const pixels = new Uint32Array(image.data.buffer);
  const shadow = Math.max(1, Math.round(scale * 0.9));

  const isShaded = (at: number) => {
    for (let step = 1; step <= shadow; step += 1) {
      const above = tops[at - width * step] ?? 0;

      if (above > tops[at]! && parts[above - 1]!.casts) return true;
    }

    return false;
  };

  const isOutlined = (at: number, next: number) =>
    tops[next]! > tops[at]! && parts[tops[next]! - 1]!.outlined;

  const isCut = (at: number) =>
    isOutlined(at, at - 1) || isOutlined(at, at + 1) || isOutlined(at, at - width);

  // This runs for every pixel, most of them empty, so it makes no lists.
  const neighborOf = (at: number) => {
    if (inks[at - width] !== EMPTY) return inks[at - width]!;
    if (inks[at - 1] !== EMPTY) return inks[at - 1]!;
    if (inks[at + 1] !== EMPTY) return inks[at + 1]!;

    return inks[at + width]!;
  };

  const colorAt = (at: number): number => {
    const inked = inks[at]!;

    if (inked === EMPTY) {
      const next = neighborOf(at);

      return next === EMPTY ? 0 : colors[skinOf(next) * 8 + LINE]!;
    }

    let tone = toneOf(inked);

    if (tone < LINE) {
      if (isShaded(at)) tone = Math.min(DARKEST, tone + 1);
      if (isCut(at)) tone = Math.min(DARKEST, tone + 1);
      if (tone < 3 && inks[at - width] === EMPTY) tone = 0;
    }

    return colors[skinOf(inked) * 8 + tone]!;
  };

  // The outline lies one pixel around what is there.
  const firstX = Math.max(1, area.left - 1);
  const firstY = Math.max(1, area.top - 1);
  const lastX = Math.min(width - 2, area.right + 1);
  const lastY = Math.min(height - 2, area.bottom + 1);

  for (let y = firstY; y <= lastY; y += 1) {
    for (let x = firstX; x <= lastX; x += 1) {
      const color = colorAt(y * width + x);

      if (color) pixels[y * width + (flip ? width - 1 - x : x)] = color;
    }
  }

  return image;
}

/** Draws any animal made of PARTS on the stage of the raptor. */
export function drawAnimal(
  context: CanvasRenderingContext2D,
  parts: readonly Part[],
  x: number,
  ground: number,
  scale: number,
  colors: Uint32Array,
  flip = false,
) {
  const picture = rasterize(parts, scale);

  stamp(
    context,
    paint(picture, parts, scale, colors, flip),
    x - picture.width / 2,
    ground - (FEET + ROOM) * scale,
  );
}

/** Draws the raptor with its feet on GROUND around X, SCALE cells for each unit of its stage, and
 * returns where its mouth is. */
export function drawRaptor(
  context: CanvasRenderingContext2D,
  x: number,
  ground: number,
  scale: number,
  pose: Pose = {},
  look: Look = {},
): Point {
  const { parts, mouth } = body(pose);

  drawAnimal(context, parts, x, ground, scale, palette(look.night ?? 0), look.flip);

  const ahead = (mouth[0] - MIDDLE) * scale;

  return [look.flip ? x - ahead : x + ahead, ground - (FEET - mouth[1]) * scale];
}
