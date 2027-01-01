import { cycle, ease, fraction, mix, smooth } from "../math";
import type { Joint } from "../shapes";
import { bend, between, claw, DARKEST, light, limb, lit, type Part } from "./parts";
import { EMPTY, ink } from "./skins";

/** How far the heel and the toes turn during one step, from touching the ground to the next. */
const HEEL = [-0.42, -0.3, -0.12, 0.25, 0.78, 1.15, 0.95, 0.1];
const TOES = [-0.12, 0, 0, 0.12, 0.75, 1.15, 0.7, -0.2];

/** How far one step reaches. The ground moves by the same way, so no foot ever slides. */
export const STEP = 34;

/** From the middle of a foot to the tips of its toes. */
const TIP = 9;

/** Where the raptor has its middle on the stage. */
const MIDDLE = 52;

/** Where a foot is that takes no step, as in a jump. */
export interface Foot {
  /** So far before the hip, and so high above the ground, or below it once the body is up. */
  ahead: number;
  up: number;
  /** How the heel and the toes turn, in radians: above 0, the heel rises and the toes point down. */
  heel: number;
  toe: number;
}

interface Leg {
  hip: readonly [number, number];
  /** Where in its step the leg is: on the ground in the first half, in the air in the second. */
  turn: number;
  /** From 0, standing, to 1, running. */
  run: number;
  /** How high the foot is lifted. */
  rise: number;
  size: number;
  ground: number;
  /** The leg behind the body is darker. */
  behind: boolean;
  foot?: Foot | undefined;
  floor?: ((across: number) => number) | undefined;
}

export function hindLeg({
  hip,
  turn,
  run,
  rise,
  size,
  ground,
  behind,
  foot: set,
  floor,
}: Leg): Part[] {
  const darker = behind ? 2 : 0;
  const step = fraction(turn);
  const grounded = step < 0.5;
  const half = grounded ? step * 2 : (step - 0.5) * 2;

  const running = grounded ? mix(STEP / 2, -STEP / 2, half) : mix(-STEP / 2, STEP / 2, ease(half));

  const standing = behind ? -3.5 : 3.5;
  const x = set
    ? hip[0] + set.ahead * size
    : hip[0] + 1 + mix(standing, running, run) * mix(0.75, 1, size);
  const stepped = grounded ? 0 : Math.sin(Math.PI * half ** 0.8) * rise * run;

  const heel = set?.heel ?? mix(-0.42, cycle(HEEL, turn), run);
  const toe = set?.toe ?? mix(0, cycle(TOES, turn), run);
  const shank = 11.5 * size;

  // Somebody sees below a floor that is not solid ground, so the toes that push off stay on it.
  const pushed = floor ? Math.sin(toe) * TIP * size : 0;
  const lift = set ? set.up * size : Math.max(stepped, pushed);
  const deep = floor?.(x - MIDDLE) ?? 0;

  const foot: [number, number] = [x, ground + deep - 1.4 - lift];
  const ankle: [number, number] = [
    foot[0] + Math.sin(heel) * shank,
    foot[1] - Math.cos(heel) * shank,
  ];
  const knee = bend(hip, ankle, 15 * size, 17.5 * size);

  /** A joint on the foot: so far towards the toes, so far above the sole. */
  const onFoot = (ahead: number, above: number, radius: number): Joint => [
    foot[0] + Math.cos(toe) * ahead + Math.sin(toe) * above,
    foot[1] + Math.sin(toe) * ahead - Math.cos(toe) * above,
    radius,
  ];

  const violet = lit("violet", darker);

  const toes = [
    claw([onFoot(7.6, 0.5, 1.15), onFoot(9.6, 0.5, 0.95), onFoot(11.6, -1, 0.3)], darker),
    claw([onFoot(3.4, 1.8, 0.95), onFoot(5.6, 2, 0.8), onFoot(7.4, 0.9, 0.3)], darker + 1),
  ];

  const middle = between(ankle, foot);

  const sole = limb(
    [
      [...ankle, 1.9],
      [middle[0] - 0.5, middle[1], 1.55],
      [...foot, 1.75],
      onFoot(4.4, 0, 1.45),
      onFoot(8.2, 0.2, 1.15),
    ],
    24,
    violet,
  );

  // The raised toe carries the long claw that raptors are known for.
  const raised = [
    limb([onFoot(0.6, 1, 1.5), onFoot(1.8, 2.6, 1.35), onFoot(3, 3.8, 1.15)], 10, violet),
    claw(
      [onFoot(2.8, 3.7, 1.15), onFoot(4.4, 5, 1), onFoot(6.2, 4.7, 0.75), onFoot(7.4, 3, 0.25)],
      darker,
    ),
  ];

  // Thigh and shin in one curve, with long feathers at the back of the knee and the heel.
  const thigh = limb(
    [
      [hip[0] - 1, hip[1] - 7, 3.6 * size],
      [hip[0] - 1, hip[1] - 2, 7.2 * size],
      [hip[0] + 0.5, hip[1] + 2, 8.4 * size],
      [...between(hip, knee, 0.72), 6.6 * size],
      [knee[0] - 0.4, knee[1] + 0.6, 4.4 * size],
      [...between(knee, ankle), 3.1 * size],
      [...ankle, 1.9],
    ],
    40,
    (at, dither) => {
      const feathers =
        at.across > 0
          ? smooth(0.3, 0.55, at.along) *
            smooth(0.98, 0.8, at.along) *
            0.38 *
            fraction(at.distance / 4.4)
          : 0;

      if (at.out > 1 + feathers) return EMPTY;

      const cuff = at.along > 0.9 + dither * 0.02;

      const stripe =
        !cuff && at.along > 0.5 && fraction(at.distance / 5.2 + at.across * 0.12) < 0.34;

      const tone = light(at, dither) + (stripe ? 1 : 0) + darker;

      return ink(cuff ? "violet" : "pink", Math.min(DARKEST, tone));
    },
    { casts: true, outlined: !behind },
  );

  return [...toes, sole, ...raised, thigh];
}
