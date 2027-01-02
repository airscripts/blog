import { clamp } from "./math";
import { STEP } from "./raptor/leg";

/** How fast the legs turn, in radians a second. */
const PACE = 9;

/** From so far away the steps get shorter, in units. */
const SLOWS = 30;

/** How much the length of a step can change in a second. */
const CHANGE = 4;

/** Closer than this it has arrived. */
const NEAR = 0.4;

/** A longer pause, as in a hidden tab, is no walk. */
const LONGEST = 0.1;

/** A walk to a place that may move meanwhile. The legs always turn at one pace, and only the steps get
 * shorter at the end, so no foot hangs in the air while the body slows down. */
export class Walk {
  /** Where the legs are in their turn. */
  phase = 0;
  /** From 0, standing, to 1, the longest steps. Below 0 it goes back. */
  stride = 0;
  private last: number | undefined;

  constructor(public at: number) {}

  /** Moves on to TIME, in seconds, on the way to GOAL. */
  to(goal: number, time: number) {
    const passed = clamp(time - (this.last ?? time), 0, LONGEST);
    const far = goal - this.at;
    const wanted = Math.abs(far) < NEAR ? 0 : clamp(far / SLOWS, -1, 1);
    const change = CHANGE * passed;

    this.last = time;
    this.stride += clamp(wanted - this.stride, -change, change);

    const turned = PACE * passed * Math.sign(this.stride);

    this.phase += turned;
    this.at += (Math.abs(this.stride) * turned * STEP) / Math.PI;
  }
}
