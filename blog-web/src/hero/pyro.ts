import { type Landscape, scaleOf } from "../world/landscape";
import { clamp } from "../world/math";
import { drawRaptor } from "../world/raptor";
import { STEP } from "../world/raptor/leg";
import { Walk } from "../world/walk";

/** How much of the way its head turns in one usual step. */
const TURN = 0.16;

const JUMP_SECONDS = 1 / 1.5;

/** How long Pyro stands before it walks on, in seconds. */
const STANDS = 5;

/** Where it walks to and fro, as parts of the width, and where it stands at first. */
const WIDE = { from: 0.6, to: 0.82, first: 0.65 };
const NARROW = { from: 0.38, to: 0.62, first: 0.52 };

/** How far below the line of the ground each foot leaves its print, in units. */
const NEAR_FOOT = 4;
const FAR_FOOT = -1;

/** From the heel of a foot that stands to the middle of the body, in units. */
const HEEL = 3;

/** Pyro at the lake. It walks along the shore, leaves its tracks, and looks back at them. */
export class Pyro {
  private walk = new Walk(0);
  private goal = 0;
  private isPlaced = false;
  private way: 1 | -1 = 1;
  /** How far the legs have turned, which is always ahead, whichever way it walks. */
  private turned = 0;
  private steps = 0;
  private waits = STANDS;
  private clock = 0;
  /** From 1, taking off, to 0, back on the ground. */
  private leap = 0;
  private look = 0;
  private jaw = 0;
  private scare = 0;

  constructor(private readonly landscape: Landscape) {}

  private get range() {
    return this.landscape.view.narrow ? NARROW : WIDE;
  }

  /** The middle of its body, in cells. */
  get x() {
    return Math.round(this.walk.at * this.scale);
  }

  get scale() {
    return scaleOf(this.landscape.view);
  }

  /** Which way it looks. */
  get heading() {
    return this.way;
  }

  /** How high above the ground the feet are. */
  get lift() {
    return Math.sin(clamp(this.leap) * Math.PI) * 13 * this.landscape.view.unit;
  }

  /** Puts Pyro at its place for a new size of the picture, at the end of the tracks that it left. */
  settle() {
    const { view, tracks } = this.landscape;
    const { scale, range } = this;
    const at = (view.width * range.first) / scale;

    this.walk = new Walk(at);
    this.goal = at;
    this.way = 1;
    this.turned = 0;
    this.steps = 0;
    this.waits = STANDS;
    this.isPlaced = true;

    tracks.clear();

    for (let back = Math.floor(at / STEP) + 1; back >= 0; back -= 1) {
      const isNear = back % 2 === 0;
      const x = (at - back * STEP - (isNear ? 2 : -4)) * scale;

      tracks.step(x, isNear ? NEAR_FOOT : FAR_FOOT, 1);
    }
  }

  /** Stands still for so many SECONDS. */
  pause(seconds: number) {
    this.goal = this.walk.at;
    this.waits = seconds;
  }

  jump() {
    if (this.leap <= 0) this.leap = 1;

    this.jaw = 1;
    this.pause(3);
  }

  /** Ducks, as whoever remembers a falling star would. */
  duck() {
    this.pause(2.6);
    this.scare = 1;
  }

  update(step: number) {
    if (!this.isPlaced) this.settle();

    this.clock += step;
    this.waits -= step;

    if (this.waits < 0) this.stroll();

    const { phase } = this.walk;

    this.walk.to(this.goal, this.clock);
    this.turned += (this.walk.phase - phase) * this.way;
    this.landscape.tracks.update(step);
    this.leavePrints();

    if (this.leap > 0) this.leap -= step / JUMP_SECONDS;

    this.jaw = Math.max(0, this.jaw - step * 1.1);
    this.scare = Math.max(0, this.scare - step / 2.4);
  }

  /** Turns around, and walks to the other end of its way. */
  private stroll() {
    const { view } = this.landscape;
    const { range, scale } = this;
    const from = (view.width * range.from) / scale;
    const to = (view.width * range.to) / scale;

    this.goal = this.walk.at > (from + to) / 2 ? from : to;
    this.way = this.goal > this.walk.at ? 1 : -1;
    this.waits = Math.abs(this.goal - this.walk.at) / 60 + STANDS * (0.9 + Math.random() * 0.6);
  }

  /** Each foot that comes down leaves its print. */
  private leavePrints() {
    const steps = Math.floor(this.turned / Math.PI);

    if (steps === this.steps) return;

    this.steps = steps;

    if (Math.abs(this.walk.stride) < 0.3) return;

    const { scale, way } = this;
    const isNear = steps % 2 === 0;
    const ahead = (STEP / 2) * Math.abs(this.walk.stride) - HEEL + (isNear ? -2 : 2);
    const x = (this.walk.at + way * ahead) * scale;

    this.landscape.tracks.step(x, isNear ? NEAR_FOOT : FAR_FOOT, way);
  }

  /** POINTER is where the visitor points across the picture, from 0 to 1, if they do. */
  draw(time: number, still: boolean, pointer: number | undefined) {
    if (!this.isPlaced) this.settle();

    const { view } = this.landscape;
    const { scale, x, way } = this;
    const isScared = this.scare > 0;
    const isInAir = this.lift > 0;
    const stride = Math.abs(this.walk.stride);

    let target = isScared ? 1.2 : stride > 0.2 ? 0.1 : Math.sin(time * 0.9) * 0.5;

    if (pointer !== undefined && stride < 0.2) {
      target = clamp(((pointer * view.width - x) / (view.width * 0.4)) * way, -1, 1);
    }

    this.look += (target - this.look) * (still ? 1 : 1 - (1 - TURN) ** view.pace);

    const pose = {
      stride: isInAir ? 0.5 : stride,
      phase: isInAir ? 0.9 : this.turned,
      look: this.look,
      jaw: this.jaw,
      flap: isInAir ? 0.55 + Math.sin(time * 22) * 0.45 : 0,
      blink: time % 3.7 < 0.13,
      sway: time * 1.6,
      crouch: isScared ? 0.5 : 0,
    };

    const feet = view.ground + 1 - this.lift;

    drawRaptor(view.context, x, feet, scale, pose, { night: view.night, flip: way < 0 });
  }
}
