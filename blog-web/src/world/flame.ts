import type { Brush } from "./brush";

/** Each layer of a flame: how wide and how high it is, and its color. */
const LAYERS = [
  [3.1, 10.5, "#e8503a"],
  [2.4, 8, "#ff9a2e"],
  [1.6, 5.4, "#ffe25a"],
  [0.8, 2.8, "#ffffff"],
] as const;

/** A flame that stands on X, Y, and ends in a point that licks from side to side. */
export function drawFlame(brush: Brush, x: number, y: number, size: number, time: number) {
  LAYERS.forEach(([wide, high, color], layer) => {
    const tall = high * size * (1 + Math.sin(time * 7 + layer) * 0.1);

    brush.color = color;

    for (let up = 0; up < tall; up += 1) {
      const t = up / tall;
      const half = wide * size * Math.sin((0.28 + t * 0.72) * Math.PI) ** 0.9;
      const lick =
        (Math.sin(time * 6 - t * 4) * 0.9 + Math.sin(time * 11 - t * 7) * 0.5) * t * size;

      if (half > 0.3) brush.dot(x + lick - half, y - up, half * 2);
    }
  });
}
