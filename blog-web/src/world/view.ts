import { Brush } from "./brush";
import { type Colors, colorsAt } from "./palette";

/** One value for a wide picture and one for a tall one, such as on a phone. */
export interface Fitting {
  wide: number;
  narrow: number;
}

interface Size {
  /** How many screen pixels one pixel of the picture takes. */
  cell: number;
  /** The size of the picture in its own pixels. */
  width: number;
  height: number;
  /** The scale of what stands in the picture. */
  unit: number;
  /** Where feet touch the ground. */
  ground: number;
}

/** A part of the picture, in its own pixels. */
export interface Area {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Whether a place lies in AREA. */
export const isIn = (area: Area | undefined, x: number, y: number) =>
  area !== undefined && x > area.left && x < area.right && y > area.top && y < area.bottom;

/** What a picture needs to know about the view that it is painted for. */
export type Easel = Pick<View, "width" | "height" | "unit" | "narrow" | "colors" | "night">;

/** The speeds of what flies count in steps, of which there are so many in a second. */
const USUAL = 30;

/** One canvas with its size, its colors, and how far the landscape has moved. */
export class View implements Size {
  readonly brush: Brush;

  cell = 0;
  width = 0;
  height = 0;
  unit = 1;
  ground = 0;

  /** From 0, day, to 1, night. */
  night = 0;
  offset = 0;
  /** How much of the usual step, a thirtieth of a second, passed since the last picture. */
  pace = 1;
  colors: Colors = colorsAt(0);
  /** Where the title stands, so that no star shines through its letters. */
  title: Area | undefined;

  private painted: string | undefined;

  constructor(
    readonly canvas: HTMLCanvasElement,
    /** In how many steps the colors change between day and night. */
    private readonly steps: number,
  ) {
    const context = canvas.getContext("2d");

    if (!context) throw new Error("This browser cannot draw on a canvas.");

    this.brush = new Brush(context);
  }

  get context() {
    return this.brush.context;
  }

  /** The name of the light that the colors were made for. */
  get light() {
    return this.painted ?? "";
  }

  /** Sets the pace of a picture that comes STEP seconds after the last one. */
  follow(step: number) {
    this.pace = step * USUAL;
  }

  /** Whether there is room only for a tall picture. */
  get narrow() {
    return this.width < 260;
  }

  choose({ wide, narrow }: Fitting) {
    return this.narrow ? narrow : wide;
  }

  resize(size: Size) {
    const { cell, width, height } = size;

    if (cell === this.cell && width === this.width && height === this.height) return;

    Object.assign(this, size);
    this.painted = undefined;

    this.canvas.width = width;
    this.canvas.height = height;
    this.canvas.style.width = `${width * cell}px`;
    this.canvas.style.height = `${height * cell}px`;
  }

  /** Brings the colors up to date, and calls PAINT only when what it painted is out of date. */
  prepare(paint: () => void) {
    const step = Math.round(this.night * this.steps) / this.steps;
    const key = String(step);

    if (key === this.painted) return;

    this.painted = key;
    this.colors = colorsAt(step);
    paint();
  }
}
