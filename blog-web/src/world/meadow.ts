import type { Drawing, PutBox } from "./backdrop";
import { blend } from "./color";
import { noise } from "./math";
import type { Easel, View } from "./view";

/** The number of each tone. */
const TONE = {
  ground: 0,
  deep: 1,
  turf: 2,
  tip: 3,
  leaf: 4,
  leafLit: 5,
  bone: 6,
  shell: 7,
} as const;

/** A meadow also needs to know where its ground is. */
type Ground = Pick<View, "ground">;

/** How high the grass stands at a place: small pointed blades of different height, side by side. */
function grassAt({ unit }: { unit: number }, at: number, tall: number): number {
  const wide = Math.max(3, Math.round(2.6 * unit));
  const blade = Math.floor(at / wide);
  const across = (at - blade * wide + 0.5) / wide;
  const point = 1 - Math.abs(across * 2 - 1);

  return Math.round((0.6 + noise(blade + 3) ** 1.6 * tall * point) * unit);
}

/** Grass in front of the feet, so whoever stands here stands in the meadow and not on it. */
export function drawBlades(view: View, x: number, reach: number) {
  const { context, ground, unit, colors } = view;

  for (let at = Math.round(x - reach); at < x + reach; at += 1) {
    const high = grassAt(view, at + 31, 4);

    context.fillStyle = colors.near;
    context.fillRect(at, ground + 2 - high, 1, high - 2 + Math.round(2.4 * unit));

    if (high > 2 * unit) {
      context.fillStyle = colors.nearLit;
      context.fillRect(at, ground + 2 - high, 1, 1);
    }
  }
}

/** The fronds of a fern on each of its sides: how far they reach, and how high they rise. */
const FRONDS = [
  [6, 5],
  [4, 7],
  [7, 2.4],
] as const;

function paintFern(put: PutBox, unit: number, x: number, ground: number) {
  for (const side of [-1, 1]) {
    for (const [reach, rise] of FRONDS) {
      for (let step = 0; step < reach * unit; step += 1) {
        const t = step / (reach * unit);

        put(
          t > 0.5 ? TONE.leafLit : TONE.leaf,
          x + side * step,
          ground - Math.sin(t * 2.3) * rise * unit,
          1,
          1 + (step % 2),
        );
      }
    }
  }
}

const KNUCKLES = [
  [-1, -1],
  [-1, 1],
  [8.4, -1],
  [8.4, 1],
] as const;

function paintBone(put: PutBox, unit: number, x: number, y: number) {
  put(TONE.bone, x, y, 9 * unit, 1.4 * unit);

  for (const [across, down] of KNUCKLES) {
    put(TONE.bone, x + across * unit, y + down * unit, 2 * unit, 1.6 * unit);
  }
}

function paintAmmonite(put: PutBox, unit: number, x: number, y: number) {
  const radius = 3.4 * unit;

  for (let angle = 0; angle < 15; angle += 0.22) {
    const far = radius * (1 - angle / 17);

    put(TONE.shell, x + Math.cos(angle) * far, y + Math.sin(angle) * far);
  }
}

/** Grass with small stones below it. */
function paintTurf(put: PutBox, { width, unit }: Easel, ground: number) {
  for (let at = 0; at < width; at += 1) {
    const high = grassAt({ unit }, at, 5);

    put(TONE.turf, at, ground - high, 1, high + Math.round(2.4 * unit));
    put(TONE.tip, at, ground - high);

    if (noise(at * 11) > 0.93) {
      const down = Math.round((4 + noise(at * 5) * 9) * unit * 0.7);

      put(TONE.leaf, at, ground + down, 1 + Math.round(noise(at) * 2 * unit));
    }
  }
}

/** The meadow of VIEW, with ferns above and old bones below for who looks closely. */
export const meadowOf = (view: Ground): Drawing => ({
  colors: ({ colors }) => [
    colors.ground,
    blend(colors.ground, "#120726", 0.55),
    blend(colors.near, colors.ground, 0.25),
    blend(colors.nearLit, colors.near, 0.35),
    colors.near,
    colors.nearLit,
    blend(colors.ground, "#ffe3ee", 0.5),
    blend(colors.ground, "#ffb52e", 0.5),
  ],

  paint: (easel, put) => {
    const { ground } = view;
    const { width, height, unit } = easel;
    const deep = height - ground;
    const gap = 30 * unit;
    const buried = ground + Math.round(deep * 0.55);

    put(TONE.ground, 0, ground, width, deep);
    put(TONE.deep, 0, ground + Math.round(deep * 0.5), width, deep);
    paintTurf(put, easel, ground);

    for (let index = -1; index < width / gap + 2; index += 1) {
      const x = Math.round(index * gap + noise(index + 50) * gap * 0.7);
      const kind = noise(index + 11);

      if (kind < 0.42) paintFern(put, unit, x, ground);
      else if (kind > 0.86) paintBone(put, unit, x, buried);
      else if (kind > 0.76) paintAmmonite(put, unit, x, buried);
    }
  },
});
