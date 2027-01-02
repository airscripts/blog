import { mix } from "../math";
import { type Color, pack, parse, tint } from "../color";

/** Each material: lit edge, light, base, shade, deep shade, and the line around it. */
const SKINS = {
  pink: ["#ffd2b0", "#ff83ae", "#fa5595", "#d23683", "#96246f", "#47134f"],
  cream: ["#fffbe8", "#ffecd2", "#ffd3bf", "#f3a0ab", "#bf638b", "#47134f"],
  violet: ["#d3a6ee", "#8353c6", "#5f36a4", "#452585", "#301866", "#1c0c42"],
  gold: ["#fffcd8", "#ffe57e", "#ffc93c", "#f7952f", "#c95738", "#47134f"],
  horn: ["#ffffff", "#fff3e0", "#ead3d4", "#b597b6", "#7b5f91", "#2a1350"],
  eye: ["#ffffff", "#ffe25a", "#ffb02c", "#d9651f", "#5b1f35", "#160830"],
  mouth: ["#ff9db0", "#e8607f", "#b83a62", "#83244e", "#5a173f", "#3a0d30"],
  shell: ["#ffffff", "#fff6ee", "#ffe6df", "#eebccb", "#b983ad", "#4b2263"],
} as const;

export type Skin = keyof typeof SKINS;

const NAMES = Object.keys(SKINS) as Skin[];
const INDEX = Object.fromEntries(NAMES.map((name, index) => [name, index])) as Record<Skin, number>;

const VIOLET = parse("#3c1f8f");
const MOONLIGHT = parse("#d9c6ff");

/** How many steps the turn from day to night has. */
const STEPS = 12;

export const LINE = 5;
export const EMPTY = -1;

/** A material and its tone in one number, since a picture holds thousands of them. */
export const ink = (skin: Skin, tone: number) => INDEX[skin] * 8 + tone;

export const skinOf = (inked: number) => inked >> 3;
export const toneOf = (inked: number) => inked & 7;

function atNight(skin: Skin, color: Color, tone: number, night: number): Color {
  // The eyes keep their fire.
  if (skin === "eye") return color;

  return tone === 0
    ? tint(color, MOONLIGHT, night * 0.6)
    : tint(color, VIOLET, night * mix(0.1, 0.16, tone));
}

const palettes = new Map<number, Uint32Array>();

/** The pixel for each ink at NIGHT, which runs from 0 to 1. */
export function palette(night: number): Uint32Array {
  const step = Math.round(night * STEPS);
  const known = palettes.get(step);

  if (known) return known;

  const colors = new Uint32Array(NAMES.length * 8);

  for (const name of NAMES) {
    SKINS[name].forEach((color, tone) => {
      colors[ink(name, tone)] = pack(atNight(name, parse(color), tone, step / STEPS));
    });
  }

  palettes.set(step, colors);

  return colors;
}
