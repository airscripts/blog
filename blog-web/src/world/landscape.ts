import { Backdrop } from "./backdrop";
import { LongNeck } from "./longneck";
import { clamp, noise } from "./math";
import { Particles } from "./particles";
import { edgeAt, LAKE_TOP, shoreOf } from "./shore";
import { drawLights, type Lights, paintSky, type Place, placeLights } from "./sky";
import { Tracks } from "./tracks";
import { type Easel, type Fitting, View } from "./view";

interface Options {
  /** How far down the sun and the moon stand, as a part of the height. */
  lights: Fitting;
}

/** The long-necks at the far side of the lake: where they stand as parts of the width, how deep in the
 * water as a part of the lake, how large beside Pyro, and where they look. */
const HERD = [
  { wide: 0.465, narrow: 0.86, deep: 0.03, size: 0.22, near: 0.1, flip: true },
  { wide: 0.29, narrow: 0.22, deep: 0.16, size: 0.4, near: 0.45, flip: false },
] as const;

/** The one that answers. */
const LEADER = 1;

/** How long a long-neck drinks and then looks around, in seconds. */
const DRINKS = 9;
const LOOKS = 5;

/** Below this height, as on a phone on its side, Pyro is smaller and stays below the words. */
const LOW = 110;

/** Screen cells for each unit of Pyro and of what belongs to it. */
export const scaleOf = ({ width, height, narrow }: Pick<Easel, "width" | "height" | "narrow">) =>
  Math.min(
    3.2,
    (height * (narrow ? 0.42 : height < LOW ? 0.47 : 0.53)) / 66,
    (width * (narrow ? 0.8 : 0.56)) / 142,
  );

/** The shore of a lake in the jungle, where long-necks drink and Pyro leaves its tracks. */
export class Landscape {
  readonly view: View;
  readonly particles = new Particles();
  readonly tracks = new Tracks();

  /** Whether the light is on its way to the night, or was the last time it moved. */
  toNight = true;

  private readonly herd = HERD.map(({ near }) => new LongNeck(near));
  private readonly shore: Backdrop;

  /** Painted anew for each size and each light. */
  private sky: HTMLCanvasElement | undefined;

  /** Until when the leader looks up because somebody called it. */
  private calledUntil = -Infinity;

  constructor(
    canvas: HTMLCanvasElement,
    private readonly options: Options,
  ) {
    this.view = new View(canvas, 26);
    this.shore = new Backdrop(shoreOf(this.view));
  }

  /** Whole screen pixels for each pixel of the picture, so that each is a perfect square. Says whether
   * the picture has another size now. */
  fit(cell: number): boolean {
    const frame = this.view.canvas.parentElement;

    if (!frame) return false;

    const width = Math.max(40, Math.ceil(frame.clientWidth / cell));
    const height = Math.max(40, Math.ceil(frame.clientHeight / cell));

    const { view } = this;
    const isNew = width !== view.width || height !== view.height || cell !== view.cell;

    if (isNew) {
      this.sky = undefined;
      this.shore.clear();
    }

    view.resize({
      cell,
      width,
      height,
      unit: clamp(height / 150, 1, 2.6),
      ground: height - Math.round(height * 0.13),
    });

    return isNew;
  }

  get lights(): Lights {
    return placeLights(this.view, this.view.choose(this.options.lights), this.toNight);
  }

  /** Where the leader of the herd stands, and how large it is. */
  get leader(): Place & { scale: number } {
    return this.standing(LEADER);
  }

  /** Makes the leader look up for a while. */
  call(time: number) {
    this.calledUntil = time + LOOKS;
  }

  /** Brings the colors up to date. */
  private light() {
    this.view.prepare(() => {
      this.sky = undefined;
    });
  }

  /** Paints one picture that is missing in this light, and tells whether there was one, so that a page
   * can begin without one long pause. */
  warm(): boolean {
    this.light();

    if (!this.sky) {
      this.sky = paintSky(this.view);

      return true;
    }

    if (this.shore.isPainted) return false;

    this.shore.in(this.view.light, this.view);

    return true;
  }

  private standing(index: number): Place & { scale: number } {
    const { view } = this;
    const { deep, size, ...across } = HERD[index]!;
    const top = view.height * LAKE_TOP;
    const scale = scaleOf(view) * size;

    return {
      x: Math.round(view.width * view.choose(across)),
      y: Math.round(top + (view.ground - top) * deep + 5 * scale),
      scale,
    };
  }

  /** What lies behind Pyro. */
  drawBehind(time: number, moving: boolean) {
    const { view } = this;
    const { context } = view;

    this.light();
    context.drawImage((this.sky ??= paintSky(view)), 0, 0);
    drawLights(view, this.lights, time);
    context.drawImage(this.shore.in(view.light, view), 0, 0);
    this.drawGlints(time);
    this.drawHerd(time, moving);
    this.tracks.draw(view, scaleOf(view));
  }

  /** What flies in front of Pyro. */
  drawInFront(time: number) {
    this.particles.draw(this.view, time);
  }

  private drawHerd(time: number, moving: boolean) {
    const { view } = this;

    this.herd.forEach((one, index) => {
      const { x, y, scale } = this.standing(index);
      const turn = (time + index * 6) % (DRINKS + LOOKS);
      const isCalled = index === LEADER && time < this.calledUntil;
      const goal = isCalled || turn > DRINKS || (!moving && index === LEADER) ? 1 : 0;

      one.up = moving ? one.up + (goal - one.up) * Math.min(1, 0.045 * view.pace) : goal;

      one.draw(view, x, y, scale, {
        sway: time * 0.9 + index * 2,
        blink: (time + index) % 4.3 < 0.16,
        flip: HERD[index]!.flip,
      });

      this.drawWater(x, y, scale, time);
    });
  }

  /** The water lies over the feet of whoever stands in it, in rings that move. */
  private drawWater(x: number, y: number, scale: number, time: number) {
    const { brush, colors, night } = this.view;
    const top = Math.round(y - 7 * scale);
    const reach = 36 * scale;

    for (let row = 0; row <= 8 * scale; row += 1) {
      const wide = reach * (1 - (row / (8 * scale)) * 0.35) + Math.sin(time * 1.2 + row) * 1.5;

      brush.color = row === 0 ? colors.low : row % 2 ? colors.far : colors.low;
      brush.faded(row === 0 ? 0.9 : night > 0.5 ? 0.75 : 0.8, () => {
        brush.dot(x - 2 * scale - wide, top + row, wide * 2);
      });
    }
  }

  /** The water moves below the sun or the moon. */
  private drawGlints(time: number) {
    const { brush, height, unit, night, ground } = this.view;
    const { sun, moon, radius } = this.lights;
    const { x } = night > 0.5 ? moon : sun;
    const top = Math.round(height * LAKE_TOP) + 1;
    const deep = edgeAt(this.view, x) - top - 2;

    if (ground <= top) return;

    brush.color = night > 0.5 ? "#c9b3ea" : "#fff0b8";

    // Short broken streaks, which lie closer together in the middle and spread towards the viewer.
    for (let row = 0; row < deep; row += 1) {
      const reach = radius * (0.35 + (row / deep) * 0.75);

      for (let streak = 0; streak < 4; streak += 1) {
        const own = noise(row * 5 + streak);
        const shine = Math.sin(time * (1.1 + own) + own * 20);

        if (shine < 0.1) continue;

        const out = (noise(row * 11 + streak * 3) - 0.5) * 2;

        brush.dot(
          x + out * Math.abs(out) * reach,
          top + row,
          (1 + shine * 2.5 * (1 - Math.abs(out))) * unit,
        );
      }
    }
  }
}
