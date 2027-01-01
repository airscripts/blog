import type { Drawing, PutBox } from "./backdrop";
import { blend } from "./color";
import { noise } from "./math";
import type { Easel } from "./view";

/** Where the lake begins and ends, as parts of the height. */
export const LAKE = { top: 0.74, bottom: 0.84 } as const;

/** The number of each tone. The rows of the lake come last, because a tall picture has more of them. */
const TONE = {
  lit: 0,
  plain: 1,
  dark: 2,
  /** The same stones behind the mist at the foot of the mountains. */
  mist: 3,
  snow: 6,
  snowShade: 7,
  /** Each wood has three tones, like its trees: plain, lit, and dark. */
  paleWood: 8,
  wood: 11,
  nearWood: 14,
  shore: 17,
  shoreLit: 18,
  glint: 19,
  lakeEdge: 20,
  lake: 21,
} as const;

const lakeOf = (height: number) => {
  const top = Math.round(height * LAKE.top);

  return { top, deep: Math.round(height * LAKE.bottom) - top };
};

function colorsOf({ height, colors, night }: Easel): string[] {
  const isDark = night > 0.5;
  const lit = blend(colors.far, colors.hill, isDark ? 0 : 0.28);
  const plain = blend(colors.far, colors.hill, isDark ? 0.5 : 0.6);
  const dark = blend(colors.hill, colors.wood, isDark ? 0.5 : 0.4);
  const pale = blend(colors.hill, colors.low, 0.3);
  const { deep } = lakeOf(height);

  // The lake holds the light of the sky.
  const lake = Array.from({ length: deep }, (_, y) =>
    blend(colors.low, colors.mid, 0.25 + (y / deep) * 0.6),
  );

  return [
    lit,
    plain,
    dark,
    ...[lit, plain, dark].map((stone) => blend(stone, colors.low, 0.35)),
    blend(colors.cloud, colors.farLit, isDark ? 0.1 : 0),
    blend(colors.shade, colors.hill, isDark ? 0.3 : 0.22),
    pale,
    blend(pale, colors.low, 0.25),
    blend(pale, colors.hill, 0.5),
    colors.hill,
    colors.hillLit,
    colors.hillDark,
    colors.near,
    colors.nearLit,
    colors.nearDark,
    colors.wood,
    colors.woodLit,
    blend(colors.low, "#ffffff", 0.45),
    colors.hillLit,
    ...lake,
  ];
}

/** The peaks of the range: where they stand, how high they are, and how wide, as parts of the picture. */
const PEAKS = [
  [-0.02, 0.24, 0.9],
  [0.16, 0.17, 0.8],
  [0.4, 0.22, 0.9],
  [0.6, 0.34, 1.05],
  [0.72, 0.27, 0.9],
  [0.86, 0.22, 0.85],
  [1.03, 0.31, 0.9],
] as const;

/** How far a slope reaches out of its line at a depth, in units: crags, and smaller stones on them. */
const crag = (down: number, seed: number) =>
  Math.sin(down / 5.1 + seed * 3) * 1.6 +
  Math.sin(down / 2.3 + seed * 7) * 0.8 +
  (noise(Math.floor(down / 1.5) + seed * 13) - 0.5) * 1.6;

/** Mountains with snow, lit from the side of the sun, with smaller ridges that run down each side. */
function paintMountains(put: PutBox, { width, height, unit }: Easel) {
  const foot = height * LAKE.top;

  PEAKS.map((peak, index) => ({ peak, index }))
    .sort((one, other) => other.peak[1] - one.peak[1])
    .forEach(({ peak: [across, tall, slope], index }) => {
      const middle = across * width;
      const high = tall * height;

      for (let down = 0; down < high; down += 1) {
        const deep = down / unit;
        const y = Math.round(foot - high + down);
        const grows = Math.min(1, deep / 4) * unit;
        const left = middle - down * slope + crag(deep, index) * grows;
        const right = middle + down * slope + crag(deep, index + 9) * grows;
        const ridge = middle + (crag(deep * 0.8, index + 4) * 1.7 - deep * 0.12) * grows;

        for (let x = Math.max(0, Math.round(left)); x < Math.min(width, right); x += 1) {
          const isLit = x > ridge;
          const far = Math.abs(x - ridge) / unit;

          // Ridges run down from the crest, and each throws a shade.
          const fold = Math.sin(far * 0.75 - deep * 0.42 + index * 2 + Math.sin(deep / 3) * 0.7);
          const isShade = isLit ? fold > 0.62 : fold < 0.2;
          const tongue = Math.sin(far * 1.1 + index * 5) * 2.4 + Math.sin(far * 0.47) * 2;
          const isSnow = deep < (high / unit) * 0.36 + tongue && !(deep > 5 && fold > 0.86);
          const isMist = down > high * 0.8 && ((x + y) & 1) === 0;

          const stone = (isLit ? 0 : 1) + (isShade ? 1 : 0);
          const white = isLit && !isShade ? TONE.snow : TONE.snowShade;

          put(isMist ? TONE.mist + stone : isSnow ? white : stone, x, y);
        }
      }
    });
}

/** A conifer in the three tones of its wood, which begin with PLAIN. Its branches hang in tiers that end in
 * points, with light on the side of the sun. */
function paintPine(put: PutBox, x: number, foot: number, tall: number, plain: number) {
  const lit = plain + 1;
  const dark = plain + 2;
  const middle = Math.round(x);
  const high = Math.round(tall);
  const crown = Math.round(tall * 0.92);
  const tier = Math.max(3, Math.round(tall / 9));

  put(dark, middle, foot - high * 0.1, Math.max(1, tall * 0.045), high * 0.1);

  for (let down = 0; down < crown; down += 1) {
    const y = Math.round(foot) - high + down;
    const level = Math.floor(down / tier);
    const at = (down % tier) / tier;
    // Each tier begins narrower than the one above ended, and grows wider further down.
    const wide = ((level + 1) * tier * 0.3 + 0.6) * (0.42 + at * 0.68);
    const left = Math.round(wide * (0.92 + noise(level + x) * 0.2));
    const right = Math.round(wide * (0.92 + noise(level * 3 + x) * 0.2));

    for (let side = -left; side <= right; side += 1) {
      const out = side < 0 ? -side / (left || 1) : side / (right || 1);
      // The tips hang below the rest of their tier.
      const isTip = at > 0.82 && out < 0.72 && ((side + level) & 1) === 0;
      const isShade = side < -left * 0.3 || (at < 0.3 && level > 0 && out < 0.75);
      const isLight =
        side > 0 && out > 0.3 && at > 0.36 && (out > 0.6 || ((side + down) & 1) === 0);

      put(isTip || isShade ? dark : isLight ? lit : plain, middle + side, y);
    }
  }
}

/** The far shore, the lake, and the near woods. The middle stays open for what stands at the camp. */
function paintHighland(put: PutBox, easel: Easel) {
  const { width, height, unit, narrow } = easel;
  const { top, deep } = lakeOf(height);
  const bottom = top + deep;

  paintMountains(put, easel);

  /** A wood at the far shore. The trees behind are paler than those before them. */
  const wood = (tall: number, gap: number, seed: number, tone: number) => {
    for (let x = -gap; x < width + gap; x += gap * (0.6 + noise(x + seed) * 0.8)) {
      paintPine(put, x, top + 1, tall * (0.6 + noise(x * 3 + seed) * 0.7), tone);
    }
  };

  wood(17 * unit, 6.5 * unit, 11, TONE.paleWood);
  put(TONE.wood, 0, top - 3 * unit, width, 3 * unit + 1);
  wood(12.5 * unit, 5.5 * unit, 3, TONE.wood);
  put(TONE.wood + 2, 0, top, width, 1);

  for (let y = 0; y < deep; y += 1) put(y ? TONE.lake + y : TONE.lakeEdge, 0, top + 1 + y, width);

  for (let glint = 0; glint < width / 7; glint += 1) {
    const y = top + 2 + noise(glint + 9) * (deep - 2);

    put(TONE.glint, noise(glint) * width, y, (1 + noise(glint * 3) * 5) * unit);
  }

  // The near shore rises on both sides.
  for (let x = 0; x < width; x += 1) {
    const side = Math.abs(x / width - 0.5) * 2;
    const rise = side ** 3 * 0.05 * height + Math.sin(x / (17 * unit)) * 0.8 * unit;
    const y = Math.round(bottom - rise);

    put(TONE.shore, x, y, 1, height - y);
    put(TONE.shoreLit, x, y, 1, 1);
    if ((x + y) & 1) put(TONE.shoreLit, x, y + 1);
    if (noise(x * 7) > 0.8) put(TONE.shore, x, y - 1 - noise(x) * 2 * unit, 1, 3);
  }

  const stands = narrow
    ? ([
        [0.02, 46],
        [0.93, 40],
        [1.01, 52],
      ] as const)
    : ([
        [0.01, 44],
        [0.045, 34],
        [0.3, 26],
        [0.335, 33],
        [0.93, 36],
        [0.965, 48],
        [1, 40],
      ] as const);

  for (const [across, tall] of stands) {
    paintPine(put, across * width, height * 0.93, tall * unit, TONE.nearWood);
  }
}

export const highland: Drawing = {
  colors: colorsOf,
  paint: (easel, put) => paintHighland(put, easel),
};
