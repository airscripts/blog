import { Tones } from "./tones";
import type { Easel } from "./view";

/** Paints a box in one of the tones of a drawing. Every box covers at least one cell. */
export type PutBox = (tone: number, x: number, y: number, wide?: number, high?: number) => void;

/** Something that stands still, as large as the whole picture. */
export interface Drawing {
  /** The color of each of its tones in this light. */
  colors(easel: Easel): readonly string[];
  /** Says where each tone goes. The light has no say in that. */
  paint(easel: Easel, put: PutBox): void;
}

/** DRAWING, painted once for each size. A new light only gives its tones other colors. */
export class Backdrop {
  private tones: Tones | undefined;
  private light = "";

  constructor(private readonly drawing: Drawing) {}

  get isPainted() {
    return this.tones !== undefined;
  }

  /** Forgets what was painted for another size. */
  clear() {
    this.tones = undefined;
  }

  /** The picture in the light with this name. */
  in(light: string, easel: Easel): HTMLCanvasElement {
    const isNew = !this.tones;
    const tones = (this.tones ??= this.paint(easel));

    if (isNew || light !== this.light) {
      tones.light(this.drawing.colors(easel));
      tones.show(0, tones.width);
      this.light = light;
    }

    return tones.context.canvas;
  }

  private paint(easel: Easel): Tones {
    const tones = new Tones(easel.width, easel.height);

    this.drawing.paint(easel, (tone, x, y, wide = 1, high = 1) => {
      const from = Math.round(x);
      const to = Math.min(tones.width, from + Math.max(1, Math.round(wide)));

      for (let at = Math.max(0, from); at < to; at += 1) {
        tones.put(at, Math.round(y), Math.max(1, Math.round(high)), tone);
      }
    });

    return tones;
  }
}
