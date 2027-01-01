import { describe, expect, it } from "vitest";

import { Flow, type Reading } from "./flow";
import { polygon } from "./shapes";

const JOINTS = [
  [2, 3, 1],
  [9, 12, 3],
  [20, 6, 2],
  [26, 15, 0.5],
] as const;

const blank = (): Reading => ({
  along: 0,
  distance: 0,
  out: 0,
  across: 0,
  normalX: 0,
  normalY: 0,
});

const places = Array.from({ length: 30 * 20 }, (_, index) => [index % 30, index / 30] as const).map(
  ([x, y]) => [x + 0.5, Math.floor(y) + 0.5] as const,
);

/** Rows one after the other, and columns one after the other. */
const byColumn = [...places].sort(([x], [otherX]) => x - otherX);

describe("a flow", () => {
  it("reads a place the same way, whichever place was read before", () => {
    const flow = new Flow(JOINTS, 40);
    const read = new Map<string, Reading | undefined>();

    for (const [x, y] of places) {
      const reading = blank();

      read.set(`${x} ${y}`, flow.read(x, y, reading) ? reading : undefined);
    }

    for (const [x, y] of byColumn) {
      const reading = blank();

      expect(flow.read(x, y, reading) ? reading : undefined).toEqual(read.get(`${x} ${y}`));
    }

    expect([...read.values()].filter(Boolean).length).toBeGreaterThan(50);
  });

  it("finds a joint on the curve, and nothing far from it", () => {
    const flow = new Flow(JOINTS, 40);
    const reading = blank();

    expect(flow.read(2, 3, reading)).toBe(true);
    expect(reading).toMatchObject({ along: 0, out: 0 });
    expect(flow.read(2, 19, reading)).toBe(false);
  });
});

describe("a polygon", () => {
  // The notch in the middle of its upper side is outside.
  const notched = polygon([
    [0, 0],
    [4, 0],
    [5, 6],
    [6, 0],
    [10, 0],
    [10, 10],
    [0, 10],
  ]);

  it.each([
    [2, 3, true],
    [5, 3, false],
    [8, 3, true],
    [5, 8, true],
    [12, 3, false],
    [5, 12, false],
  ])("knows whether %d, %d is inside", (x, y, inside) => {
    expect(notched.contains(x, y)).toBe(inside);
  });
});
