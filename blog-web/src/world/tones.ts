import { pack, parse } from "./color";
import { createCanvas } from "./stamp";

/** A place without a tone is empty, and shows what lies behind. */
const EMPTY = 0;

/** A picture made of a few numbered tones. What has which tone is worked out once, and a new light only
 * gives the tones other colors, which is quick enough to do between two frames. */
export class Tones {
  readonly context: CanvasRenderingContext2D;
  private readonly tones: Uint8Array;
  private readonly pixels: ImageData;
  /** The pixel that shows each tone. */
  private readonly colors = new Uint32Array(256);
  private readonly cells: Uint32Array;

  constructor(
    readonly width: number,
    readonly height: number,
  ) {
    this.context = createCanvas(width, height);
    this.tones = new Uint8Array(width * height);
    this.pixels = this.context.createImageData(width, height);
    this.cells = new Uint32Array(this.pixels.data.buffer);
  }

  /** Gives the first tone the first of COLORS, and so on. */
  light(colors: readonly string[]) {
    colors.forEach((color, tone) => {
      this.colors[tone + 1] = pack(parse(color));
    });
  }

  clear(from: number, to: number) {
    for (let row = 0; row < this.tones.length; row += this.width) {
      this.tones.fill(EMPTY, row + from, row + to);
    }
  }

  /** Paints a column of HIGH cells. What lies outside of the picture is left out. */
  put(x: number, y: number, high: number, tone: number) {
    const end = Math.min(this.height, y + high);

    for (let at = Math.max(0, y); at < end; at += 1) this.tones[at * this.width + x] = tone + 1;
  }

  /** Shows the columns FROM to TO in the colors of this light. */
  show(from: number, to: number) {
    const { tones, cells, colors, width } = this;

    for (let row = 0; row < tones.length; row += width) {
      for (let at = row + from; at < row + to; at += 1) cells[at] = colors[tones[at]!]!;
    }

    this.context.putImageData(this.pixels, 0, 0, from, 0, to - from, this.height);
  }
}
