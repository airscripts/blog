import { Flow, type Reading } from "../flow";
import { clamp, mix } from "../math";
import type { Box, Joint, Shape } from "../shapes";
import { EMPTY, ink, type Skin } from "./skins";

/** One piece of the raptor. Later parts lie over earlier ones. */
export interface Part {
  box: Box;
  /** The ink at a place, or EMPTY. DITHER alternates between -0.5 and 0.5 like a checkerboard, so
   * two tones meet in a clean pattern. */
  inkAt(x: number, y: number, dither: number): number;
  /** Whether it darkens the parts below it, as something that stands out does. */
  casts?: boolean;
  /** Whether a dark line separates it from the parts below. */
  outlined?: boolean;
}

type Paint = (reading: Reading, dither: number) => number;

export const DARKEST = 4;

/** A flat tone for a surface that turns away from the light by AMOUNT. */
export function shade(amount: number, dither: number): number {
  const turned = amount + dither * 0.1;

  if (turned < -0.42) return 1;
  if (turned < 0.34) return 2;

  return turned < 0.82 ? 3 : 4;
}

/** The light comes from above and a little from the front. */
export const light = ({ normalX, normalY }: Reading, dither: number) =>
  shade(normalY * 0.93 - normalX * 0.3, dither);

// Every limb is read many thousand times for each frame, always one place after the other.
const reading: Reading = { along: 0, distance: 0, out: 0, across: 0, normalX: 0, normalY: 0 };

export function limb(
  joints: readonly Joint[],
  detail: number,
  paint: Paint,
  more: Pick<Part, "casts" | "outlined"> = {},
): Part {
  const flow = new Flow(joints, detail);

  return {
    ...more,
    box: flow.box,
    inkAt: (x, y, dither) => (flow.read(x, y, reading) ? paint(reading, dither) : EMPTY),
  };
}

export function flat(skin: Skin, tone: number, shape: Shape): Part {
  const inked = ink(skin, tone);

  return { box: shape.box, inkAt: (x, y) => (shape.contains(x, y) ? inked : EMPTY) };
}

/** A limb of one material, lit from above. */
export const lit =
  (skin: Skin, darker = 0): Paint =>
  (at, dither) =>
    at.out > 1 ? EMPTY : ink(skin, Math.min(DARKEST, light(at, dither) + darker));

interface Feather {
  from?: Skin;
  to?: Skin;
  /** Where along the feather its dipped tip begins. */
  dip?: number;
  bend?: number;
  darker?: number;
}

/** One long feather with a light upper half, a darker lower half, and a dipped tip. */
export function plume(
  x: number,
  y: number,
  angle: number,
  length: number,
  width: number,
  { from = "gold", to = "violet", dip = 0.66, bend = 0, darker = 0 }: Feather = {},
): Part {
  const joint = (t: number, radius: number): Joint => {
    const turned = angle + bend * t;

    return [x + Math.cos(turned) * length * t, y + Math.sin(turned) * length * t, radius];
  };

  const joints = [
    joint(0, width * 0.4),
    joint(0.3, width * 0.86),
    joint(0.65, width),
    joint(0.88, width * 0.72),
    joint(1, 0.2),
  ];

  const paint: Paint = ({ along, out, normalY }) => {
    if (out > 1) return EMPTY;

    const skin = along > dip + out * 0.08 ? to : from;
    const tone = normalY < -0.1 ? 1 : normalY < 0.55 ? 2 : 3;

    return ink(skin, Math.min(DARKEST, tone + darker));
  };

  return limb(joints, 18, paint, { casts: true });
}

/** A curved claw: lit along its back, dark along its hollow, dipped where it leaves the skin. */
export function claw(joints: readonly Joint[], darker = 0): Part {
  return limb(joints, 14, ({ along, out, normalY }) => {
    if (out > 1) return EMPTY;

    const across = normalY < -0.05 ? 0 : normalY < 0.5 ? 1 : 3;
    const tone = along < 0.16 ? 3 : across;

    return ink("horn", Math.min(DARKEST, tone + darker));
  });
}

/** Where two bones of the given lengths meet between FROM and TO, bent to the front. */
export function bend(
  [fromX, fromY]: readonly [number, number],
  [toX, toY]: readonly [number, number],
  upper: number,
  lower: number,
): [number, number] {
  const wide = toX - fromX;
  const high = toY - fromY;
  const length = Math.hypot(wide, high) || 1;
  const reach = clamp(length, 1, upper + lower - 0.4);

  const along = (upper * upper - lower * lower + reach * reach) / (2 * reach);
  const out = Math.sqrt(Math.max(0, upper * upper - along * along));

  return [
    fromX + (wide / length) * along + (high / length) * out,
    fromY + (high / length) * along - (wide / length) * out,
  ];
}

export const between = (
  from: readonly number[],
  to: readonly number[],
  t = 0.5,
): [number, number] => [mix(from[0]!, to[0]!, t), mix(from[1]!, to[1]!, t)];
