import { blend, pack, parse } from "./color";
import { clamp, mix } from "./math";
import { drawAnimal } from "./raptor";
import { claw, DARKEST, light, limb, type Part, shade } from "./raptor/parts";
import { EMPTY, ink, LINE, type Skin } from "./raptor/skins";
import type { Joint } from "./shapes";
import type { View } from "./view";

interface Stance {
  /** From 0, drinking, to 1, with its head high up. */
  up: number;
  /** A slow clock for its breath and its tail. */
  sway: number;
  blink: boolean;
}

/** Where its feet stand, as those of Pyro do. */
const GROUND = 61.6;

/** The neck from the shoulders to the head, while it drinks and while it looks around. */
const LOW: readonly Joint[] = [
  [76, 12, 13],
  [88, 11, 9.5],
  [101, 17, 7],
  [112, 29, 5.6],
  [120, 43, 4.8],
  [125, 54, 4.4],
];

const HIGH: readonly Joint[] = [
  [76, 10, 13],
  [87, 1, 9.5],
  [95, -12, 7],
  [100, -25, 5.6],
  [106, -36, 4.8],
  [113, -40, 4.4],
];

/** Skin with a pale belly, and broad stripes over the back. */
const hide =
  (darker = 0, apart = 0) =>
  (...[at, dither]: Parameters<Parameters<typeof limb>[2]>) => {
    if (at.out > 1) return EMPTY;

    if (at.normalY > 0.5) {
      const tone = shade(at.normalY * 0.93 - at.normalX * 0.3 - 0.42, dither);

      return ink("cream", Math.min(DARKEST, tone + darker));
    }

    const tone = Math.min(DARKEST, light(at, dither) + darker);

    if (!apart) return ink("pink", tone);

    const place = (at.distance / apart) % 1;
    const wide = 0.24 * clamp((0.15 - at.normalY) / 1.1);

    return Math.abs(place - 0.5) < wide
      ? ink("violet", Math.min(DARKEST, tone + 1))
      : ink("pink", tone);
  };

function leg(x: number, top: number, behind: boolean): Part[] {
  const darker = behind ? 2 : 0;
  const foot = GROUND - (behind ? 1.6 : 0);

  const pillar = limb(
    [
      [x - 1, top - 4, 7],
      [x, top + 6, 8.4],
      [x + 0.6, mix(top, foot, 0.56), 5.8],
      [x, foot - 9, 4.8],
      [x + 0.6, foot - 4, 5.8],
    ],
    30,
    hide(darker),
    { casts: true, outlined: !behind },
  );

  const nails = [-2.4, 1, 4.4].map((ahead) =>
    claw(
      [
        [x + ahead, foot - 2.2, 1.6],
        [x + ahead + 1, foot - 1, 1.3],
      ],
      darker,
    ),
  );

  return [pillar, ...nails];
}

/** A long-neck that looks to the right, on the stage of Pyro. */
function longneck({ up, sway, blink }: Stance): Part[] {
  const breath = Math.sin(sway) * 0.5;
  const swing = Math.sin(sway * 0.6);

  const neck = LOW.map((low, index): Joint => {
    const high = HIGH[index]!;
    // The way between the two goes ahead in a curve, as a neck of bones has to.
    const out = Math.sin(up * Math.PI) * index * 1.9;

    return [
      mix(low[0], high[0], up) + out,
      mix(low[1], high[1], up) + (index ? 0 : breath),
      low[2],
    ];
  });

  const [headX, headY] = neck.at(-1)!;
  const tilt = mix(0.95, 0.16, up) + swing * 0.04;
  const cos = Math.cos(tilt);
  const sin = Math.sin(tilt);

  const place = (x: number, y: number, radius: number): Joint => [
    headX + x * cos - y * sin,
    headY + x * sin + y * cos,
    radius,
  ];

  const head = limb(
    [place(-3, 0.4, 4.4), place(2, -0.8, 5.2), place(7, 0.2, 4), place(12.5, 1.4, 3.3)],
    20,
    hide(),
    { casts: true, outlined: true },
  );

  const eye = limb([place(2.6, -2, 1.3), place(3.8, -1.9, 1.3)], 4, ({ out }) =>
    out > 1 ? EMPTY : blink ? ink("violet", 3) : ink("eye", LINE),
  );

  const mouth = limb([place(7, 2.6, 0.5), place(13.6, 2.7, 0.5)], 6, ({ out }) =>
    out > 1 ? EMPTY : ink("violet", DARKEST),
  );

  const tail = limb(
    [
      [36, 14, 14],
      [22, 17, 9],
      [6, 24, 5.6],
      [-10, 32 + swing, 3.4],
      [-24, 35 + swing * 2.4, 2],
      [-36, 32 + swing * 4, 0.7],
    ],
    44,
    hide(0, 9),
  );

  const body = limb(
    [
      [32, 16, 11],
      [42, 13 + breath, 18],
      [56, 13 + breath, 21.5],
      [70, 13 + breath, 19],
      [82, 11 + breath, 11],
    ],
    44,
    hide(0, 9.5),
    { casts: true },
  );

  return [
    ...leg(46, 24, true),
    ...leg(79, 22, true),
    tail,
    limb(neck, 50, hide(0, 9), { casts: true }),
    ...leg(36, 22, false),
    ...leg(69, 22, false),
    body,
    head,
    mouth,
    eye,
  ];
}

const SKINS: readonly Skin[] = ["pink", "cream", "violet", "horn", "eye"];

/** Colors of the land around it, because whoever is far away stands in the haze. NEAR runs from 0 to 1. */
function colorsOf({ colors, night }: Pick<View, "colors" | "night">, near: number) {
  const isDark = night > 0.5;
  const haze = blend(colors.low, colors.mid, 0.5);
  const through = (color: string) => pack(parse(blend(haze, color, 0.5 + near * 0.5)));
  const lit = isDark ? blend(colors.farLit, "#e6d4ff", 0.3) : blend(colors.low, "#ffffff", 0.35);

  const base = isDark ? colors.far : blend(colors.hill, colors.wood, 0.45);
  const deep = isDark ? colors.wood : blend(colors.wood, colors.near, 0.4);

  const tones: Record<string, readonly string[]> = {
    pink: [lit, blend(base, lit, 0.35), base, blend(base, deep, 0.45), deep],
    cream: [lit, blend(base, lit, 0.55), blend(base, lit, 0.4), blend(base, lit, 0.12), deep],
    violet: [base, blend(base, deep, 0.4), blend(base, deep, 0.6), deep, deep],
    horn: [lit, lit, blend(base, lit, 0.4), base, deep],
    eye: [lit, lit, lit, base, deep],
  };

  const pixels = new Uint32Array(64);

  for (const skin of SKINS) {
    [...tones[skin]!, blend(deep, colors.near, 0.6)].forEach((color, tone) => {
      pixels[ink(skin, tone)] = through(color);
    });
  }

  return pixels;
}

/** One of the long-necks, in the light of the moment. */
export class LongNeck {
  private light = "";
  private colors = new Uint32Array(64);

  /** From 0, drinking, to 1, looking around. */
  up = 0;

  constructor(private readonly near: number) {}

  draw(
    view: View,
    x: number,
    ground: number,
    scale: number,
    { sway, blink, flip }: { sway: number; blink: boolean; flip: boolean },
  ) {
    if (view.light !== this.light) {
      this.light = view.light;
      this.colors = colorsOf(view, this.near);
    }

    const parts = longneck({ up: this.up, sway, blink });

    drawAnimal(view.context, parts, x, ground, scale, this.colors, flip);
  }
}
