import { clamp, ease, fraction, mix, smooth } from "../math";
import type { Joint, Point } from "../shapes";
import { head } from "./head";
import { type Foot, hindLeg } from "./leg";
import { between, claw, DARKEST, light, limb, lit, type Part, plume, shade } from "./parts";
import { EMPTY, ink } from "./skins";

export interface Pose {
  /** From 0, just hatched, to 1, grown. */
  age?: number;
  /** Where it is in its run. A whole turn of two steps is 2 pi. */
  phase?: number;
  /** From 0, standing, to 1, running. */
  stride?: number;
  /** Where the head turns: back below 0, ahead above. */
  look?: number;
  jaw?: number;
  /** How far the arms open. */
  flap?: number;
  blink?: boolean;
  crouch?: number;
  /** A slow clock for breathing and the tail. */
  sway?: number;
  /** Whether it still wears a piece of its egg. */
  shell?: boolean;
  /** How far the body leans back around the hip, in radians: above 0, the chest is up. */
  pitch?: number;
  /** Where the near foot and the far one are while it takes no steps. */
  feet?: readonly [near: Foot, far: Foot];
  /** How much deeper than its middle the ground lies at a place ACROSS the raptor, where it is not flat. */
  floor?: (across: number) => number;
}

/** Below this age the tail has no feathers. */
const FEATHERED = 0.12;

/** The feathers of the arm: where they grow, how far they spread, and how long they are. */
const FLIGHT = [
  [0.98, 0.34, 34],
  [0.8, 0.27, 37],
  [0.6, 0.19, 37],
  [0.4, 0.1, 34],
  [0.2, 0, 28],
] as const;

const COVERTS = [
  [0.9, 0.3, 18],
  [0.6, 0.18, 20],
  [0.3, 0.04, 18],
] as const;

/** Pairs of tail feathers: where they grow, how far they spread, and how long they are. */
const TAIL = [
  [0.62, 0.42, 15],
  [0.45, 0.4, 17],
  [0.28, 0.36, 18],
  [0.12, 0.28, 17],
] as const;

const FINGERS = [
  [-0.05, 3.3],
  [0.5, 3.6],
  [1.1, 3],
] as const;

/** All parts of the raptor from back to front, on a stage of 104 by 66, and where its mouth is. */
export function body(pose: Pose): { parts: Part[]; mouth: Point } {
  const { age = 1, phase = 0, stride = 1, look = 0, jaw = 0 } = pose;
  const { flap = 0, blink = false, crouch = 0, sway = 0, shell = false } = pose;
  const { pitch = 0, feet, floor } = pose;

  const grown = ease(age);
  const aged = (young: number, adult: number) => mix(young, adult, grown);
  const run = clamp(stride);
  const turn = phase / (Math.PI * 2);

  const bounce = -Math.abs(Math.sin(phase + 0.5)) * 2.4 * run + run * 0.8;
  const bob = bounce + Math.sin(sway) * 0.3 * (1 - run);
  const drop = crouch * 8;
  const y = bob + drop - aged(0, 6.5);

  const hip: Point = [50, aged(39, 33.5) + y];

  /** Where a place on the body is once the body leans back. */
  const lean = <Place extends readonly number[]>(place: Place): Place => {
    if (pitch === 0) return place;

    const [x = 0, y = 0, ...rest] = place;
    const wide = x - hip[0];
    const high = y - hip[1];

    return [
      hip[0] + wide * Math.cos(pitch) + high * Math.sin(pitch),
      hip[1] + high * Math.cos(pitch) - wide * Math.sin(pitch),
      ...rest,
    ] as unknown as Place;
  };

  const spine = backbone().map(lean);
  const neck = spine.at(-1)!;

  const skull = head({
    neck: [neck[0], neck[1]],
    grown,
    jaw,
    look,
    crouch,
    blink,
    shell,
    crest: flap * 0.5 + jaw * 0.3 + Math.sin(phase * 2 - 1.2) * 0.06 * run + Math.sin(sway) * 0.04,
  });

  // Low down, a knee that rises as high as usual would show above the back.
  const legs = { turn, run, rise: 13 - crouch * 9 };
  const size = aged(0.62, 1);

  const farLeg = hindLeg({
    ...legs,
    hip: [hip[0] + 4, hip[1]],
    turn: turn + 0.5,
    size: size * 0.97,
    ground: 60.2,
    behind: true,
    foot: feet?.[1],
    floor,
  });

  const nearLeg = hindLeg({
    ...legs,
    hip,
    size,
    ground: 61.6,
    behind: false,
    foot: feet?.[0],
    floor,
  });

  return {
    mouth: skull.mouth,
    parts: [...farLeg, ...tail(), ...skull.behind, trunk(), ...nearLeg, ...arm(), ...skull.front],
  };

  /** From the tail to the skull. The head stays calm while the body bobs. */
  function backbone(): Joint[] {
    const wave = (far: number) => {
      const running = Math.sin(phase * 2 - far * 2.2) * far * 1.5 * run;

      return running + Math.sin(sway * 1.6 - far * 1.8) * far * 2.2 + crouch * far * 11;
    };

    const calm = (bob + drop) * 0.45 + crouch * 16 - aged(0, 6.5);
    const forward = run * 1.6;
    const ahead = look * 1.6 + forward;

    return [
      [aged(24, -14), aged(25, 12) + wave(1), 0.3],
      [aged(27, -4), aged(26, 14.4) + wave(0.8), aged(2.6, 1.6)],
      [aged(31, 9), aged(27, 18) + wave(0.55) + y * 0.2, aged(4.2, 2.6)],
      [aged(35, 22), aged(28.6, 23.4) + wave(0.28) + y * 0.6, aged(6, 4.2)],
      [aged(41, 34), aged(31, 27) + wave(0.08) + y * 0.9, aged(8.8, 6.4)],
      [aged(48, 46), aged(33.6, 29.6) + y, aged(10.4, 8.8)],
      [aged(55, 57), aged(34, 31) + y, aged(10.8, 8.7)],
      [aged(61, 67), aged(31.4, 29.6) + y, aged(9.6, 9.2)],
      [aged(65, 74.5) + forward * 0.5, aged(25.4, 23.4) + y * 0.9, aged(7.6, 6.9)],
      [aged(67.6, 79.4) + ahead * 0.6, aged(20, 16) + calm * 1.1 - crouch * 3.4, aged(6.6, 4.9)],
      [aged(70, 83.6) + ahead, aged(16, 9.8) + calm - Math.abs(look) * 0.3, aged(6, 4.3)],
    ];
  }

  /** The tail fan: pairs of feathers that open along the bone, and one at the end. */
  function tail(): Part[] {
    if (grown <= FEATHERED) return [];

    const open = (grown - FEATHERED) / (1 - FEATHERED);

    const onTail = (t: number) => {
      const index = Math.min(2, Math.floor(t * 3));

      return between(spine[index]!, spine[index + 1]!, t * 3 - index);
    };

    const pairs = TAIL.flatMap(([along, spread, length]) => {
      const [x, y] = onTail(along);
      const far = { darker: 1, dip: 0.5, bend: -0.12 };

      return [
        plume(x, y, Math.PI + spread, length * open, 2.7 * open, far),
        plume(x, y, Math.PI - spread, length * open, 2.7 * open, { dip: 0.5, bend: 0.12 }),
      ];
    });

    return [...pairs, plume(...onTail(0.1), Math.PI + 0.02, 17 * open, 2.6 * open, { dip: 0.35 })];
  }

  /** The body in one piece: stripes from the spine, a cream belly, and tufts on the neck. */
  function trunk(): Part {
    return limb(spine, 90, (at, dither) => {
      const { along, distance, out, across, normalX, normalY } = at;

      const tuft =
        across < 0 && along > 0.72
          ? 0.16 * smooth(0.72, 0.8, along) * smooth(1, 0.93, along) * (1 - fraction(distance / 5))
          : 0;

      if (out > 1 + tuft) return EMPTY;

      const bellyFrom =
        0.3 +
        smooth(0.62, 0.4, along) * 0.75 +
        Math.sin(distance * 0.8) * 0.04 -
        smooth(0.66, 0.86, along) * 0.1;

      if (normalY > bellyFrom && along > 0.4 && normalX > -0.75) {
        return ink("cream", shade(normalY * 0.93 - normalX * 0.3 - 0.42, dither));
      }

      const tone = light(at, dither);
      const deep = [0.35, -0.02, 0.2][Math.floor(distance / 6.6) % 3]!;
      const half = 0.3 * clamp((deep - normalY) / (deep + 1));

      const stripe =
        along > 0.2 &&
        along < 0.9 &&
        Math.abs(fraction(distance / 6.6 + normalY * 0.1) - 0.5) < half;

      return ink("pink", stripe ? Math.min(DARKEST, tone + 2) : tone);
    });
  }

  /** The arm lies folded along the chest. Its long feathers reach back, and open like a fan. */
  function arm(): Part[] {
    const open = ease(flap);
    const size = aged(0.46, 1);
    const width = aged(0.7, 1);
    const beat = Math.sin(phase * 2 - 0.8) * 0.05 * run;

    const shoulder = lean<Point>([aged(60, 69), aged(31, 27.5) + y]);

    const elbow: Point = [
      shoulder[0] + mix(-9.5, -9, open) * size,
      shoulder[1] + mix(7, -8, open) * size,
    ];

    const wrist: Point = [
      elbow[0] + mix(13, -2, open) * size,
      elbow[1] + mix(4.6, -13, open) * size,
    ];

    const fist: Point = [
      wrist[0] + mix(1.4, 0.4, open) * size,
      wrist[1] + mix(0.9, -1.6, open) * size,
    ];

    const flight = FLIGHT.map(([along, spread, length], index) => {
      const angle = mix(Math.PI - spread, Math.PI + 0.75 - index * 0.27, open) + beat;
      const long = length * size * mix(1, 1.05, open);

      return plume(...between(elbow, wrist, along), angle, long, mix(3, 4, open) * width, {
        dip: 0.6 + index * 0.03,
        bend: -0.1 + open * 0.25,
      });
    });

    const coverts = COVERTS.map(([along, spread, length], index) => {
      const [x, y] = between(elbow, wrist, along);
      const angle = mix(Math.PI - spread, Math.PI + 0.65 - index * 0.35, open) + beat;

      return plume(x, y - 1, angle, length * size, 2.9 * width, {
        from: "pink",
        to: "pink",
        dip: 2,
      });
    });

    // The claws hang while it runs and spread when the arm opens.
    const grip = Math.sin(phase * 2) * 0.08 * run;

    const fingers = FINGERS.flatMap(([spread, length], index) => {
      const angle = spread + 0.25 + grip - open * (1.5 - index * 0.1);

      const joint = (far: number, radius: number, curl = 0): Joint => [
        fist[0] + Math.cos(angle + curl) * far * size,
        fist[1] + Math.sin(angle + curl) * far * size,
        radius,
      ];

      const finger = limb(
        [[...fist, 1.15 * size], joint(length * 0.6, 0.95 * size), joint(length, 0.85 * size)],
        8,
        ({ out, normalY }) => (out > 1 ? EMPTY : ink("violet", normalY < 0 ? 1 : 3)),
      );

      const nail = claw([
        joint(length, 0.9 * size),
        joint(length + 1.9, 0.75 * size, 0.12),
        joint(length + 3.5, 0.25, 0.42),
      ]);

      return [finger, nail];
    });

    const upper = between(shoulder, elbow, 0.55);

    const sleeve = limb(
      [
        [shoulder[0] + 1.5, shoulder[1] - 1.5, 4.6 * size],
        [upper[0], upper[1] + 0.4, 4 * size],
        [elbow[0] + 0.6, elbow[1], 2.9 * size],
        [...between(elbow, wrist, 0.45), 2.5 * size],
        [...wrist, 1.6 * size],
        [...fist, 1.5 * size],
      ],
      34,
      (at, dither) => {
        if (at.along > 0.78 + dither * 0.03) return lit("violet")(at, dither);
        if (at.out > 1) return EMPTY;

        const stripe = at.along > 0.46 && fraction(at.distance / 4.2) < 0.3 && at.normalY < 0.3;

        return ink("pink", Math.min(DARKEST, light(at, dither) + (stripe ? 1 : 0)));
      },
      { casts: true, outlined: true },
    );

    return [...flight, ...coverts, ...fingers, sleeve];
  }
}
