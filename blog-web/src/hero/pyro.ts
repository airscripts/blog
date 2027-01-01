import { type Landscape, scaleOf } from "../world/landscape";
import { clamp, mix } from "../world/math";
import { drawRaptor } from "../world/raptor";
import { CENTER, FEET } from "../world/sprite";

/** How much of the way its head turns in one usual step. */
const TURN = 0.16;

const JUMP_SECONDS = 1 / 1.5;

/** How long Pyro writes before it looks up to think, in seconds. */
const WRITES = 7;
const THINKS = 2.6;

/** Where the claws hold the quill while Pyro writes, and where the journal stands beside Pyro, in the
 * units of its stage. */
const GRIP = { x: 74, y: 44.5 };
const DESK = 31;

/** Pyro at its camp. It writes in its journal, looks up to think, and watches the pointer. */
export class Pyro {
  /** From 1, taking off, to 0, back on the ground. */
  private leap = 0;
  private look = 0;
  private jaw = 0;
  private scare = 0;
  /** From 0, looking up, to 1, bent over the page. */
  private bent = 1;
  private writes = true;
  private changesIn = WRITES;
  /** How much of the page is full, from 0 to 1. */
  private page = 0.35;

  constructor(private readonly landscape: Landscape) {}

  get x() {
    const { view } = this.landscape;

    return Math.round(view.width * (view.narrow ? 0.52 : 0.745));
  }

  get scale() {
    return scaleOf(this.landscape.view);
  }

  /** How high above the ground the feet are. */
  get lift() {
    return Math.sin(clamp(this.leap) * Math.PI) * 13 * this.landscape.view.unit;
  }

  /** Looks up from the page for so many SECONDS. */
  pause(seconds: number) {
    this.writes = false;
    this.changesIn = seconds;
  }

  jump() {
    if (this.leap <= 0) this.leap = 1;

    this.jaw = 1;
    this.pause(2.4);
  }

  /** Ducks, as whoever remembers a falling star would. */
  duck() {
    this.pause(2.6);
    this.scare = 1;
  }

  update(step: number) {
    this.changesIn -= step;

    if (this.changesIn < 0) {
      this.writes = !this.writes;
      this.changesIn = (this.writes ? WRITES : THINKS) * (0.8 + Math.random() * 0.5);
    }

    this.bent += ((this.writes ? 1 : 0) - this.bent) * Math.min(1, step * 5);

    // A full page is turned, and the next one begins.
    if (this.bent > 0.9) this.page = this.page >= 1.15 ? 0 : this.page + step / 16;

    if (this.leap > 0) this.leap -= step / JUMP_SECONDS;

    this.jaw = Math.max(0, this.jaw - step * 1.1);
    this.scare = Math.max(0, this.scare - step / 2.4);
  }

  /** POINTER is where the visitor points across the picture, from 0 to 1, if they do. */
  draw(time: number, still: boolean, pointer: number | undefined) {
    const { view } = this.landscape;
    const { bent, scale, x } = this;
    const isScared = this.scare > 0;
    const isInAir = this.lift > 0;

    let target = isScared ? 1.2 : bent > 0.5 ? 0.5 : Math.sin(time * 0.9) * 0.4;

    if (pointer !== undefined && bent < 0.5) {
      target = clamp((pointer * view.width - x) / (view.width * 0.4), -1, 1);
    }

    this.look += (target - this.look) * (still ? 1 : 1 - (1 - TURN) ** view.pace);

    const pose = {
      stride: isInAir ? 0.5 : 0,
      phase: isInAir ? 0.9 : 0,
      look: this.look,
      jaw: this.jaw,
      flap: isInAir ? 0.55 + Math.sin(time * 22) * 0.45 : 0,
      blink: time % 3.7 < 0.13,
      sway: time * 1.6,
      crouch: isScared ? 0.5 : bent * 0.34,
      pitch: -0.1 * bent,
    };

    const feet = view.ground + 1 - this.lift;

    drawRaptor(view.context, x, feet, scale, pose, { night: view.night });
    this.landscape.drawDesk(x + DESK * scale);
    this.drawJournal();

    if (!isInAir) this.drawQuill(time, still);
  }

  /** The open journal: two pages that bend up at the sides, with what is written so far. It is drawn
   * pixel by pixel, because letters this small would only blur. */
  private drawJournal() {
    const { brush, ground, night } = this.landscape.view;
    const { scale } = this;
    const middle = Math.round(this.x + DESK * scale);
    const wide = Math.round(12.5 * scale);
    const high = Math.max(6, Math.round(7.5 * scale));
    const foot = Math.round(ground - 14.5 * scale);
    const paper = night > 0.5 ? "#e6d9f2" : "#ffffff";
    const fold = night > 0.5 ? "#b9a3d6" : "#dccbe6";

    /** How far a page rises away from the fold. */
    const bend = (out: number) => Math.round(Math.sin((out / wide) * 2.2) * 2 * scale);

    for (let side = -wide; side <= wide; side += 1) {
      const out = Math.abs(side);
      const y = foot - bend(out);

      brush.color = "#5c1350";
      brush.dot(middle + side, y - high - 1, 1, high + 4);
      brush.color = "#e04088";
      brush.dot(middle + side, y + 1, 1, 1);

      if (out === wide) continue;

      brush.color = out < 2 ? fold : paper;
      brush.dot(middle + side, y - high, 1, high + 1);
    }

    brush.color = night > 0.5 ? "#6a4aa8" : "#8f6fc4";

    const from = 3;
    const length = wide - 3 - from;
    const lines = Math.floor((high - 1) / 2);

    for (const side of [-1, 1]) {
      for (let line = 0; line < lines; line += 1) {
        const full = side < 0 ? 1 : clamp(this.page * lines - line);
        const ends = length * full * (line === lines - 1 ? 0.6 : 1);

        for (let at = 0; at < ends; at += 1) {
          // Words have gaps between them.
          if ((at + line * 2 + (side > 0 ? 1 : 0)) % 5 === 4) continue;

          const out = from + (side < 0 ? length - 1 - at : at);

          brush.dot(middle + side * out, foot - bend(out) - high + 2 + line * 2);
        }
      }
    }
  }

  /** One of its own feathers, which scratches over the page. */
  private drawQuill(time: number, still: boolean) {
    const { brush, ground } = this.landscape.view;
    const { scale, x, bent } = this;
    const scratch = still ? 0 : Math.sin(time * 17) * 0.7 * bent;
    const along = clamp((this.page * 3) % 1) * 5 * bent;

    const at = (across: number, down: number) => ({
      x: x + (across - CENTER) * scale,
      y: ground + (down - FEET) * scale,
    });

    const grip = GRIP.y - (1 - bent) * 5;
    const nib = at(GRIP.x + 7 + along + scratch, mix(grip + 1, 45.5, bent));
    const tip = at(GRIP.x + 1 + along * 0.5 + scratch * 2, grip - 21);
    const steps = Math.round((nib.y - tip.y) * 1.5);

    for (let step = 0; step <= steps; step += 1) {
      const t = step / steps;
      const bow = Math.sin(t * Math.PI) * 2.2 * scale;
      const px = mix(nib.x, tip.x, t) + bow;
      const py = mix(nib.y, tip.y, t);
      const vane = t < 0.38 ? 0 : Math.sin(((t - 0.38) / 0.62) * Math.PI) ** 0.6 * 2.7 * scale;

      if (vane > 0.5) {
        brush.color = "#1d1238";
        brush.dot(px - vane - 1, py, vane * 2 + 2);
        brush.color = t > 0.8 ? "#ff9a5c" : "#ffd447";
        brush.dot(px - vane, py, vane * 2);
      }

      brush.color = t < 0.06 ? "#1d1238" : "#ffffff";
      brush.dot(px, py, Math.max(1, scale * 0.7));
    }
  }
}
