import type { Drawing, PutBox } from "./backdrop";
import { blend } from "./color";
import { noise } from "./math";
import type { Easel, View } from "./view";

/** Where the lake begins, as a part of the height. It ends at the mud. */
export const LAKE_TOP = 0.66;

/** How far the mud reaches up behind the feet, in units. */
const BEACH = 7;

/** The number of each tone. The rows of the lake come last, because a tall picture has more of them. */
const TONE = {
  farWood: 0,
  farWoodLit: 1,
  wood: 2,
  woodLit: 3,
  woodDark: 4,
  glint: 5,
  foam: 6,
  wet: 7,
  mud: 8,
  mudLit: 9,
  mudDark: 10,
  deep: 11,
  leaf: 12,
  leafLit: 13,
  leafDark: 14,
  lake: 15,
} as const;

/** A shore also needs to know where its ground is. */
type Ground = Pick<View, "ground">;

/** Where the water meets the mud, at a place across the picture. */
export const edgeAt = ({ ground, unit }: Pick<View, "ground" | "unit">, x: number) =>
  Math.round(
    ground - BEACH * unit + (Math.sin(x / (23 * unit)) + Math.sin(x / (9 * unit)) * 0.4) * unit,
  );

/** Round crowns of trees, side by side, over a slow line of hills. */
function crownsAt(x: number, gap: number, seed: number, unit: number): number {
  const at = Math.floor(x / gap);
  let high = 0;

  for (let tree = at - 1; tree <= at + 2; tree += 1) {
    const middle = (tree + noise(tree + seed) * 0.7) * gap;
    const radius = gap * (0.62 + noise(tree * 3 + seed) * 0.5);
    const far = (x - middle) / radius;

    if (Math.abs(far) >= 1) continue;

    high = Math.max(
      high,
      Math.sqrt(1 - far * far) * radius * 0.8 + noise(tree * 7 + seed) * 4 * unit,
    );
  }

  return high;
}

function paintWoods(put: PutBox, { width, height, unit }: Easel) {
  const foot = Math.round(height * LAKE_TOP);

  const wood = (hills: number, gap: number, seed: number, plain: number, lit: number) => {
    for (let x = 0; x < width; x += 1) {
      const hill =
        (Math.sin(x / (61 * unit) + seed) + Math.sin(x / (27 * unit) + seed * 2) * 0.4) * 4;
      const high = Math.max(2, (hills + hill) * unit + crownsAt(x, gap, seed, unit));
      const top = Math.round(foot - high);
      const slope = crownsAt(x + 1, gap, seed, unit) - crownsAt(x - 1, gap, seed, unit);

      put(plain, x, top, 1, foot - top);

      // The sun stands on the right, so each crown is lit where it falls to that side.
      if (slope < 0.4) put(lit, x, top, 1, Math.max(1, (slope < -0.5 ? 2.4 : 1.2) * unit));
    }
  };

  wood(19, 11 * unit, 4, TONE.farWood, TONE.farWoodLit);
  wood(5, 8 * unit, 9, TONE.wood, TONE.woodLit);

  for (let x = 0; x < width; x += 1) {
    put(TONE.woodDark, x, foot - (1 + noise(Math.floor(x / 3)) * 2) * unit, 1, 3 * unit);
  }
}

function paintLake(put: PutBox, { width, height, unit }: Easel, view: Ground) {
  const top = Math.round(height * LAKE_TOP);
  const deep = view.ground - top;

  for (let y = 0; y < deep; y += 1) put(TONE.lake + y, 0, top + y, width);

  for (let glint = 0; glint < width / 9; glint += 1) {
    const y = top + 2 + noise(glint + 9) ** 1.4 * (deep - BEACH * unit - 3);

    put(TONE.glint, noise(glint) * width, y, (1.5 + noise(glint * 3) * 6) * unit);
  }
}

/** Mud that is wet where the water was, and dries towards the viewer. */
function paintMud(put: PutBox, { width, height, unit }: Easel, view: Ground) {
  const { ground } = view;

  for (let x = 0; x < width; x += 1) {
    const edge = edgeAt({ ground, unit }, x);

    put(TONE.mud, x, edge, 1, height - edge);
    put(TONE.foam, x, edge - 1, 1, 1);
    put(TONE.wet, x, edge, 1, 1.6 * unit);
    if (x & 1) put(TONE.wet, x, edge + Math.round(1.6 * unit));

    const dark = Math.round(ground + (height - ground) * 0.62 + Math.sin(x / (31 * unit)) * unit);

    put(TONE.mudDark, x, dark, 1, height - dark);
    if (x & 1) put(TONE.mudDark, x, dark - 1);
  }

  // Low ridges that the water left behind.
  for (let ridge = 0; ridge < width / (16 * unit); ridge += 1) {
    const x = noise(ridge + 40) * width;
    const y = ground + (noise(ridge + 70) * 1.05 - 0.15) * (height - ground);
    const wide = (3 + noise(ridge * 5) * 8) * unit;

    put(TONE.mudLit, x, y, wide, 1);
    put(TONE.deep, x + unit, y + 1, wide, 1);
  }
}

/** One frond: a stem that bends over, with broad leaflets that grow shorter towards its tip. */
function paintFrond(
  put: PutBox,
  unit: number,
  {
    x,
    y,
    angle,
    length,
    bow,
  }: { x: number; y: number; angle: number; length: number; bow: number },
) {
  const apart = Math.max(4, Math.round(4.2 * unit));
  const thick = Math.max(2, Math.round(2.3 * unit));
  const stem: [number, number, number][] = [];
  let atX = x;
  let atY = y;

  for (let step = 0; step < length; step += 1) {
    const t = step / length;
    const turned = angle + bow * t * t;

    atX += Math.cos(turned);
    atY += Math.sin(turned);
    stem.push([atX, atY, turned]);
  }

  // Seen against the light, so it is one dark shape with a bright edge.
  for (const side of [1, -1]) {
    stem.forEach(([stemX, stemY, turned], step) => {
      const t = step / length;

      if (step % apart !== 0 || t < 0.14) return;

      const leaflet = length * 0.27 * Math.sin(Math.PI * (0.2 + t * 0.78)) ** 0.7;
      const way = turned + side * 1.05;
      const isLit = Math.sin(way) < 0;

      for (let out = 0; out < leaflet; out += 1) {
        const far = out / leaflet;
        const px = stemX + Math.cos(way) * out;
        const py = stemY + Math.sin(way) * out + far * far * leaflet * 0.3;
        const wide = Math.max(1, Math.round(thick * Math.sin(Math.PI * (0.3 + far * 0.68))));

        put(isLit ? TONE.leaf : TONE.leafDark, px, py, wide, wide);
      }
    });
  }

  for (const [stemX, stemY] of stem) put(TONE.leafLit, stemX, stemY);
}

/** A giant fern: fronds all around, the long ones in front. */
function paintFern(put: PutBox, unit: number, x: number, y: number, size: number) {
  const fronds = [
    [-2.35, 0.9, -1.15],
    [-0.75, 0.9, 1.15],
    [-1.5, 1, 0.5],
  ] as const;

  for (const [angle, part, bow] of fronds) {
    paintFrond(put, unit, { x, y, angle, length: size * part * unit, bow });
  }
}

/** Long blades that bend away from each other, where the mud is wet. */
function paintReeds(put: PutBox, unit: number, x: number, y: number, count: number) {
  for (let reed = 0; reed < count; reed += 1) {
    const aside = reed - (count - 1) / 2;
    const high = (9 + noise(reed + x) * 9 - Math.abs(aside) * 0.8) * unit;

    for (let up = 0; up < high; up += 1) {
      const t = up / high;
      const wide = Math.max(1, Math.round((1 - t) * 1.6 * unit));

      put(reed % 2 ? TONE.leaf : TONE.leafLit, x + aside * (1.5 + t * t * 3) * unit, y - up, wide);
    }
  }
}

/** The shore of VIEW: a jungle far away, a calm lake, and mud that keeps each step. */
export const shoreOf = (view: Ground): Drawing => ({
  colors: ({ height, colors, night }) => {
    const isDark = night > 0.5;
    const far = blend(colors.hill, colors.low, isDark ? 0.25 : 0.42);
    const mud = blend(colors.near, colors.wood, isDark ? 0.35 : 0.5);
    const deep = view.ground - Math.round(height * LAKE_TOP);

    return [
      far,
      blend(far, colors.low, 0.3),
      blend(colors.hill, colors.wood, isDark ? 0.2 : 0.35),
      blend(colors.hillLit, colors.hill, 0.35),
      blend(colors.wood, colors.near, 0.2),
      blend(colors.low, "#ffffff", isDark ? 0.25 : 0.5),
      blend(colors.low, "#ffffff", isDark ? 0.4 : 0.65),
      blend(mud, colors.low, isDark ? 0.35 : 0.42),
      mud,
      blend(mud, colors.woodLit, 0.5),
      blend(mud, colors.ground, 0.45),
      blend(mud, colors.ground, 0.62),
      colors.near,
      blend(colors.nearLit, colors.wood, 0.3),
      blend(colors.near, colors.ground, 0.6),
      // The lake holds the light of the sky, darker towards the viewer.
      ...Array.from({ length: deep }, (_, y) =>
        blend(colors.low, blend(colors.mid, colors.hill, 0.45), (y / deep) ** 0.8),
      ),
    ];
  },

  paint: (easel, put) => {
    const { width, height, unit, narrow } = easel;
    const { ground } = view;

    paintWoods(put, easel);
    paintLake(put, easel, view);
    paintMud(put, easel, view);

    const reeds = narrow
      ? [[0.9, 4]]
      : [
          [0.1, 7],
          [0.335, 4],
          [0.9, 6],
        ];

    for (const [across = 0, count = 0] of reeds) {
      const x = width * across;

      paintReeds(put, unit, x, edgeAt({ ground, unit }, x) + 2 * unit, count);
    }

    const ferns = narrow
      ? [
          [-0.02, 28],
          [1.03, 34],
        ]
      : [
          [0.012, 44],
          [0.985, 56],
        ];

    for (const [across = 0, size = 0] of ferns) {
      paintFern(put, unit, width * across, height + 2 * unit, size);
    }
  },
});
