import { Backdrop } from "./backdrop";
import { desk, hearth, tent } from "./camp";
import { drawFlame } from "./flame";
import { highland, LAKE } from "./highland";
import { clamp, noise } from "./math";
import { drawBlades, meadowOf } from "./meadow";
import { Particles } from "./particles";
import { drawLights, type Lights, paintSky, type Place, placeLights } from "./sky";
import { drawSprite, FEET, type SpritePart } from "./sprite";
import { createCanvas } from "./stamp";
import { type Easel, type Fitting, View } from "./view";

interface Options {
  /** How far down the sun and the moon stand, as a part of the height. */
  lights: Fitting;
}

/** Where things stand at the camp, as parts of the width, and how large they are beside Pyro. */
const PLACES = {
  tent: { wide: 0.475, narrow: 0.05, size: 1.02 },
  fire: { wide: 0.61, narrow: 0.29, size: 1 },
} as const;

/** How far the sprite reaches to each side and up, in its own units. */
const SIDE = 70;

const paintSprite =
  (parts: readonly SpritePart[], size: number) =>
  (easel: Easel): HTMLCanvasElement => {
    const scale = scaleOf(easel) * size;
    const context = createCanvas(Math.ceil(SIDE * 2 * scale), Math.ceil((FEET + 4) * scale));

    drawSprite(
      context,
      parts,
      context.canvas.width / 2,
      context.canvas.height - 1,
      scale,
      easel.night,
    );

    return context.canvas;
  };

/** How to paint each small picture, and the sky, in the light of this moment. */
const PAINTERS = {
  sky: paintSky,
  tent: paintSprite(tent, PLACES.tent.size),
  hearth: paintSprite(hearth, PLACES.fire.size),
  desk: paintSprite(desk, 1),
};

type Name = keyof typeof PAINTERS;

/** Screen cells for each unit of Pyro and of what belongs to it. */
export const scaleOf = ({ width, height, narrow }: Pick<Easel, "width" | "height" | "narrow">) =>
  Math.min(3.2, (height * (narrow ? 0.42 : 0.5)) / 66, (width * (narrow ? 0.8 : 0.56)) / 142);

interface Smoke extends Place {
  life: number;
  size: number;
}

/** Pyro's camp: mountains, a lake, woods, a tent, and a fire. */
export class Landscape {
  readonly view: View;
  readonly particles = new Particles();
  private smoke: Smoke[] = [];

  /** From 0, as always, to 1, just stirred. */
  blaze = 0;

  /** Whether the light is on its way to the night, or was the last time it moved. */
  toNight = true;

  private readonly land = new Backdrop(highland);
  private readonly meadow: Backdrop;

  /** Each picture is painted when it is seen for the first time. */
  private readonly painted = new Map<Name, HTMLCanvasElement>();

  constructor(
    canvas: HTMLCanvasElement,
    private readonly options: Options,
  ) {
    this.view = new View(canvas, 26);
    this.meadow = new Backdrop(meadowOf(this.view));
  }

  /** Whole screen pixels for each pixel of the picture, so that each is a perfect square. */
  fit(cell: number) {
    const frame = this.view.canvas.parentElement;

    if (!frame) return;

    const width = Math.max(40, Math.ceil(frame.clientWidth / cell));
    const height = Math.max(40, Math.ceil(frame.clientHeight / cell));

    const { view } = this;

    if (width !== view.width || height !== view.height || cell !== view.cell) {
      this.painted.clear();
      this.land.clear();
      this.meadow.clear();
    }

    view.resize({
      cell,
      width,
      height,
      unit: clamp(height / 150, 1, 2.6),
      ground: height - Math.round(height * 0.1),
    });
  }

  get lights(): Lights {
    return placeLights(this.view, this.view.choose(this.options.lights), this.toNight);
  }

  /** Where the flames begin. */
  get fire(): Place {
    const { view } = this;

    return {
      x: Math.round(view.width * view.choose(PLACES.fire)),
      y: view.ground - 5 * scaleOf(view),
    };
  }

  /** Brings the colors up to date. */
  private light() {
    this.view.prepare(() => this.painted.clear());
  }

  private picture(name: Name): HTMLCanvasElement {
    const canvas = this.painted.get(name) ?? PAINTERS[name](this.view);

    this.painted.set(name, canvas);

    return canvas;
  }

  /** Paints one picture that is missing in this light, and tells whether there was one, so that a page
   * can begin without one long pause. */
  warm(): boolean {
    this.light();

    const backdrop = [this.land, this.meadow].find((one) => !one.isPainted);

    if (backdrop) {
      backdrop.in(this.view.light, this.view);

      return true;
    }

    const missing = (Object.keys(PAINTERS) as Name[]).find((name) => !this.painted.has(name));

    if (missing) this.picture(missing);

    return missing !== undefined;
  }

  private stand(name: Name, x: number) {
    const { context, ground } = this.view;
    const canvas = this.picture(name);

    context.drawImage(canvas, Math.round(x - canvas.width / 2), ground - canvas.height + 2);
  }

  /** What lies behind Pyro. */
  drawBehind(time: number, moving: boolean) {
    const { view } = this;

    this.light();
    view.context.drawImage(this.picture("sky"), 0, 0);
    drawLights(view, this.lights, time);
    view.context.drawImage(this.land.in(view.light, view), 0, 0);
    this.drawGlints(time);
    view.context.drawImage(this.meadow.in(view.light, view), 0, 0);

    this.stand("tent", view.width * view.choose(PLACES.tent));
    this.drawFire(time, moving);
  }

  /** The journal, which lies in front of Pyro's chest. */
  drawDesk(x: number) {
    this.stand("desk", x);
  }

  /** What lies in front: the grass around the feet, and all that flies. */
  drawInFront(x: number, reach: number, time: number) {
    drawBlades(this.view, x, reach);
    this.particles.draw(this.view, time);
  }

  /** The water moves below the sun or the moon. */
  private drawGlints(time: number) {
    const { brush, height, unit, night } = this.view;
    const { sun, moon, radius } = this.lights;
    const { x } = night > 0.5 ? moon : sun;
    const top = height * LAKE.top + 2;
    const deep = height * (LAKE.bottom - LAKE.top) - 4;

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

  /** The light of the fire fades out in a checkerboard, and ends where the ground begins. */
  private drawGlow() {
    const { view, fire, blaze } = this;
    const { brush, ground, night } = view;
    const scale = scaleOf(view);
    const radius = Math.round((23 + blaze * 5) * scale);
    const middle = Math.round(fire.y - 5 * scale);

    brush.faded(0.1 + night * 0.16 + blaze * 0.08, () => {
      for (let y = Math.max(-radius, -middle); y <= Math.min(radius, ground - 1 - middle); y += 1) {
        for (let x = -radius; x <= radius; x += 1) {
          const far = Math.hypot(x, y) / radius;

          if (far > 1 || (far > 0.84 && ((x & 1) | (y & 1)) !== 0)) continue;
          if (far > 0.66 && far <= 0.84 && (x + y) & 1) continue;

          brush.color = far < 0.45 && (far < 0.36 || (x + y) & 1) ? "#ffe9a0" : "#ff9a3c";
          brush.dot(fire.x + x, middle + y);
        }
      }
    });
  }

  private drawFire(time: number, moving: boolean) {
    const { view, fire, smoke } = this;
    const { brush, colors, pace } = view;
    const scale = scaleOf(view);
    const size = scale * (1.5 + this.blaze * 0.9);

    if (moving) {
      this.blaze = Math.max(0, this.blaze - pace / 75);

      if (Math.random() < 0.085 * pace) {
        smoke.push({
          x: fire.x,
          y: fire.y - size * 10,
          life: 0,
          size: 0.45 + Math.random() * 0.45,
        });
      }

      if (Math.random() < (0.05 + this.blaze * 0.5) * pace) {
        this.particles.add({
          x: fire.x + (Math.random() - 0.5) * 6 * scale,
          y: fire.y - size * 6,
          speedX: (Math.random() - 0.5) * 0.5,
          speedY: -0.7 - Math.random() * 0.6,
          size: 1,
          life: 0,
          color: Math.random() < 0.5 ? "#ffd447" : "#ff9a2e",
        });
      }
    }

    for (const puff of smoke) {
      if (moving) {
        puff.life += 0.009 * pace;
        puff.y -= 0.24 * view.unit * pace;
        puff.x += Math.sin(puff.life * 9) * 0.12 * view.unit * pace;
      }

      const fade = puff.life > 0.6 ? (1 - puff.life) * 2.5 : 1;
      const radius = Math.round((1 + puff.life * 3) * puff.size * scale * fade);

      if (radius < 1) continue;

      brush.disc(Math.round(puff.x), Math.round(puff.y), radius, colors.shade);
      brush.disc(Math.round(puff.x + 1), Math.round(puff.y - 1), radius - 1, colors.cloud);
    }

    this.smoke = smoke.filter(({ life }) => life < 1);

    this.drawGlow();
    drawFlame(brush, fire.x, fire.y - 2 * scale, size, time);
    this.stand("hearth", fire.x);
  }
}
