import { blend } from "./color";

const DAWN = {
  top: "#ff7fb3",
  mid: "#ffab8a",
  low: "#ffe27a",
  far: "#ff9a62",
  hill: "#ee6f86",
  wood: "#c4488a",
  near: "#7d2f8c",
  ground: "#2b1650",
  cloud: "#fff0f6",
  shade: "#ffc0d6",
  sun: "#fff6c9",
};

type Name = keyof typeof DAWN;
type Tones = Record<Name, string>;

const DUSK: Tones = {
  top: "#4a2391",
  mid: "#d6478f",
  low: "#ffab5e",
  far: "#c94f83",
  hill: "#8f3585",
  wood: "#632676",
  near: "#3b1560",
  ground: "#1a0c38",
  cloud: "#ff9cb5",
  shade: "#c95a96",
  sun: "#ffd98a",
};

const NIGHT: Tones = {
  top: "#0e0522",
  mid: "#2a1259",
  low: "#6a34a8",
  far: "#4a2391",
  hill: "#38197a",
  wood: "#270f5c",
  near: "#180840",
  ground: "#0d0420",
  cloud: "#5b3a9c",
  shade: "#3d2278",
  sun: "#ff5c9f",
};

export const PINK = "#ff5c9f";
export const YELLOW = "#ffd447";

/** The layers of land, which each have a lit and a dark tone too. */
export type Layer = "far" | "hill" | "wood" | "near";

const LAYERS: readonly Layer[] = ["far", "hill", "wood", "near"];

export type Colors = Tones & Record<`${Layer}Lit` | `${Layer}Dark`, string>;

/** ONE with a part of OTHER in it. */
const mixTones = (one: Tones, other: Tones, amount: number) =>
  Object.fromEntries(
    (Object.keys(DAWN) as Name[]).map((name) => [name, blend(one[name], other[name], amount)]),
  ) as Tones;

/** The colors of the landscape at NIGHT, from 0 to 1. Between day and night lies the dusk. */
export function colorsAt(night: number): Colors {
  const dark = night > 0.5;

  const tones =
    night < 0.5 ? mixTones(DAWN, DUSK, night * 2) : mixTones(DUSK, NIGHT, night * 2 - 1);

  return withSides(tones, dark);
}

/** Adds a lit and a dark side to each layer of TONES. */
function withSides(tones: Tones, dark: boolean): Colors {
  const sides = LAYERS.flatMap((layer) => [
    [`${layer}Lit`, blend(tones[layer], dark ? "#a884ff" : "#fff0b8", dark ? 0.22 : 0.32)],
    [`${layer}Dark`, blend(tones[layer], "#1d0a45", 0.22)],
  ]);

  return { ...tones, ...Object.fromEntries(sides) } as Colors;
}
