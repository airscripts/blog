import { clamp, spline } from "./math";
import type { Box, Joint } from "./shapes";

/** Where a place lies in relation to a curve. */
export interface Reading {
  /** From 0 at the first joint to 1 at the last. */
  along: number;
  /** The way along the curve, in the units of its joints. */
  distance: number;
  /** 0 on the curve, 1 on its edge, and more outside. */
  out: number;
  /** Below 0 on the left of the curve, above 0 on its right. */
  across: number;
  /** The direction in which the surface looks, for the light. */
  normalX: number;
  normalY: number;
}

/** Beyond this, as the square of `out`, a place is too far away to be read. */
const FAR = 2;

/** A smooth curve through joints, which can tell where any place lies along and across it. */
export class Flow {
  readonly box: Box;

  private readonly xs: Float32Array;
  private readonly ys: Float32Array;
  private readonly radii: Float32Array;
  private readonly distances: Float32Array;

  /** The points of the curve that reach the row that was read last, in their order. */
  private readonly near: Int16Array;
  private nears = 0;
  private row = NaN;

  constructor(
    joints: readonly Joint[],
    private readonly count: number,
  ) {
    const last = joints.length - 1;
    const box: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];

    this.xs = new Float32Array(count + 1);
    this.ys = new Float32Array(count + 1);
    this.radii = new Float32Array(count + 1);
    this.distances = new Float32Array(count + 1);
    this.near = new Int16Array(count + 1);

    for (let index = 0; index <= count; index += 1) {
      const at = (index / count) * last;
      const segment = Math.min(last - 1, Math.floor(at));

      const [before, from, to, after] = [segment - 1, segment, segment + 1, segment + 2].map(
        (joint) => joints[clamp(joint, 0, last)],
      ) as [Joint, Joint, Joint, Joint];

      const value = (part: 0 | 1 | 2) =>
        spline([before[part], from[part], to[part], after[part]], at - segment);

      const x = value(0);
      const y = value(1);
      const radius = Math.max(0.2, value(2));
      const reach = radius * 1.4 + 0.5;

      this.xs[index] = x;
      this.ys[index] = y;
      this.radii[index] = radius;

      if (index > 0) {
        const step = Math.hypot(x - this.xs[index - 1]!, y - this.ys[index - 1]!);

        this.distances[index] = this.distances[index - 1]! + step;
      }

      box[0] = Math.min(box[0], x - reach);
      box[1] = Math.min(box[1], y - reach);
      box[2] = Math.max(box[2], x + reach);
      box[3] = Math.max(box[3], y + reach);
    }

    this.box = box;
  }

  /** Pictures are read row by row, and most of a curve is too far above or below a row to matter. */
  private turnTo(y: number) {
    this.row = y;
    this.nears = 0;

    for (let index = 0; index <= this.count; index += 1) {
      const high = y - this.ys[index]!;
      const radius = this.radii[index]!;

      if ((high * high) / (radius * radius) > FAR) continue;

      this.near[this.nears] = index;
      this.nears += 1;
    }
  }

  /** Fills READING for the place X, Y, or says that it is too far away. One object is reused,
   * because this runs for every pixel of every frame. */
  read(x: number, y: number, reading: Reading): boolean {
    if (y !== this.row) this.turnTo(y);

    let nearest = Infinity;
    let at = 0;

    for (let place = 0; place < this.nears; place += 1) {
      const index = this.near[place]!;
      const wide = x - this.xs[index]!;
      const high = y - this.ys[index]!;
      const radius = this.radii[index]!;
      const far = (wide * wide + high * high) / (radius * radius);

      if (far < nearest) {
        nearest = far;
        at = index;
      }
    }

    if (nearest > FAR) return false;

    const before = Math.max(0, at - 1);
    const after = Math.min(this.count, at + 1);
    const tangentX = this.xs[after]! - this.xs[before]!;
    const tangentY = this.ys[after]! - this.ys[before]!;
    const length = Math.hypot(tangentX, tangentY) || 1;

    const wide = x - this.xs[at]!;
    const high = y - this.ys[at]!;
    const radius = this.radii[at]!;
    const ahead = (wide * tangentX + high * tangentY) / length;

    reading.along = at / this.count;
    reading.distance = this.distances[at]! + clamp(ahead, -1.5, 1.5);
    reading.out = Math.sqrt(nearest);
    reading.across = (wide * tangentY - high * tangentX) / length / radius;
    reading.normalX = wide / radius;
    reading.normalY = high / radius;

    return true;
  }
}
