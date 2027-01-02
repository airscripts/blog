import { blend } from "./color";
import { clamp } from "./math";
import type { View } from "./view";

interface Print {
  /** Its heel, across the picture, and how far below the line of the ground it lies. */
  x: number;
  down: number;
  /** 1 to the right, and -1 to the left. */
  way: 1 | -1;
  /** In seconds. */
  age: number;
}

/** How long the mud keeps a step before the water smooths it, in seconds, and how long that takes. */
const KEEPS = 50;
const FADES = 8;

/** One foot, heel first, in units: where each toe runs, and how thick it is. */
const TOES = [
  [-0.2, 1.1, 10],
  [-3, 1, 8],
  [2.6, 1, 8.4],
] as const;

/** The steps of Pyro, which stay in the mud for a while. */
export class Tracks {
  private prints: Print[] = [];

  clear() {
    this.prints = [];
  }

  step(x: number, down: number, way: 1 | -1) {
    this.prints.push({ x, down, way, age: 0 });
  }

  update(step: number) {
    for (const print of this.prints) print.age += step;

    this.prints = this.prints.filter(({ age }) => age < KEEPS + FADES);
  }

  draw({ brush, colors, ground }: View, scale: number) {
    const deep = blend(colors.near, colors.ground, 0.85);
    const rim = blend(colors.woodLit, colors.low, 0.18);

    for (const { x, down, way, age } of this.prints) {
      const left = clamp((KEEPS + FADES - age) / FADES);

      brush.faded(Math.ceil(left * 4) / 4, () => {
        const y = ground + down * scale;

        // The mud that was pushed aside catches the light below each toe.
        for (const [color, lower] of [
          [rim, 1],
          [deep, 0],
        ] as const) {
          brush.color = color;
          brush.dot(x - 2.2 * scale, y - 1.1 * scale + lower, 4.4 * scale, 2.6 * scale);

          for (const [aside, thick, length] of TOES) {
            for (let out = 0; out < length; out += 0.6) {
              const t = out / length;

              brush.dot(
                x + way * (out + 0.8) * scale,
                y + aside * t * scale + lower,
                Math.max(1, scale * 0.8),
                Math.max(1, thick * (1.4 - t * 0.7) * scale),
              );
            }
          }
        }
      });
    }
  }
}
