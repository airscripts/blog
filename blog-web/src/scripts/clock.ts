import { clamp } from "../world/math";
import { Rhythm } from "./rhythm";

export interface Frame {
  /** Seconds since the page began to move. */
  time: number;
  /** Seconds since the last frame. */
  step: number;
  /** Whether this is one still picture, for people who asked for less motion. */
  still: boolean;
}

type Draw = (frame: Frame) => void;

/** After a pause the next step is no longer than this, so nothing jumps. */
const LONGEST = 0.08;

const calm = matchMedia("(prefers-reduced-motion: reduce)");

export const isCalm = () => calm.matches;

/** Lets the page answer to whoever uses it before the work goes on. */
export const breathe = () => new Promise<void>((done) => setTimeout(done));

interface Drawing {
  draw: Draw;
  time: number;
}

/** All drawings of the page share one rhythm. Each with its own would think that it had the whole time
 * between two refreshes for itself. */
const rhythm = new Rhythm();
const drawings: Drawing[] = [];

let before = 0;
let wasCalm = isCalm();

/** A drawing that fails must not stop those after it. */
function show({ draw, time }: Drawing, step: number, still: boolean) {
  try {
    draw({ time, step, still });
  } catch (error) {
    reportError(error);
  }
}

const drawStill = (drawing: Drawing) => show(drawing, 0, true);

function loop(now: number) {
  requestAnimationFrame(loop);

  // Asking for less motion ends at a still picture. The event for it may never come while a loop
  // reads the setting in every frame.
  if (isCalm() !== wasCalm) {
    wasCalm = isCalm();
    drawings.forEach(drawStill);
  }

  if (document.hidden || isCalm() || !rhythm.isDue(now)) return;

  // The first refresh can lie before the moment at which the clock began.
  const step = clamp((now - before) / 1000, 0, LONGEST);
  const begun = performance.now();

  before = now;

  for (const drawing of drawings) {
    drawing.time += step;
    show(drawing, step, false);
  }

  rhythm.took(performance.now() - begun);
}

function start() {
  before = performance.now();
  requestAnimationFrame(loop);

  // While it moves, the next frame has the new size anyway.
  addEventListener("resize", () => {
    if (isCalm()) drawings.forEach(drawStill);
  });
}

/** Calls DRAW for each refresh of the screen while the page is visible, or for as many as the machine
 * can keep up with. When the visitor asked for less motion, it does so once for each change of the
 * page. Returns a function that draws a still picture now. */
export function startClock(draw: Draw): () => void {
  const drawing = { draw, time: 1 };

  drawStill(drawing);

  if (drawings.length === 0) start();

  drawings.push(drawing);

  return () => drawStill(drawing);
}
