export const mix = (from: number, to: number, t: number) => from + (to - from) * t;

export const clamp = (value: number, low = 0, high = 1) => Math.max(low, Math.min(high, value));

/** Starts and ends gently. */
export function ease(t: number): number {
  const at = clamp(t);

  return at * at * (3 - 2 * at);
}

/** Goes from 0 to 1 while VALUE goes from START to END. */
export const smooth = (start: number, end: number, value: number) =>
  ease((value - start) / (end - start));

export const fraction = (value: number) => value - Math.floor(value);

/** The same number between 0 and 1 for the same SEED, so a landscape looks alike at each visit. */
export const noise = (seed: number) => fraction(Math.sin(seed * 127.1) * 43758.5453);

type Four = readonly [number, number, number, number];

/** A smooth curve between the two middle values. */
export function spline([before, from, to, after]: Four, t: number): number {
  const slope = to - before;
  const bend = 2 * before - 5 * from + 4 * to - after;
  const twist = 3 * from - before - 3 * to + after;

  return 0.5 * (2 * from + slope * t + bend * t * t + twist * t ** 3);
}

/** The item at INDEX of a ring, where the first follows the last. */
export function around<T>(ring: readonly T[], index: number): T {
  return ring[((index % ring.length) + ring.length) % ring.length] as T;
}

/** A value that runs smoothly through KEYS once in each turn. */
export function cycle(keys: readonly number[], turn: number): number {
  const at = fraction(turn) * keys.length;
  const index = Math.floor(at);

  const near: Four = [
    around(keys, index - 1),
    around(keys, index),
    around(keys, index + 1),
    around(keys, index + 2),
  ];

  return spline(near, at - index);
}
