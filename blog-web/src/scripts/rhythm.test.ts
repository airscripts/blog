import { describe, expect, it } from "vitest";

import { Rhythm } from "./rhythm";

/** A screen that shows what RHYTHM decides. A picture that takes too long makes it miss refreshes. */
class Screen {
  private now = 0;

  constructor(private readonly rhythm: Rhythm) {}

  /** Runs for so many SECONDS with pictures of COST milliseconds, and counts them for each second. */
  play(hertz: number, cost: number, seconds = 4) {
    const refresh = 1000 / hertz;
    const end = this.now + seconds * 1000;
    let pictures = 0;

    while (this.now < end) {
      const isDue = this.rhythm.isDue(this.now);

      if (isDue) {
        pictures += 1;
        this.rhythm.took(cost);
      }

      this.now += refresh * Math.max(1, Math.ceil((isDue ? cost : 0) / refresh));
    }

    return Math.round(pictures / seconds);
  }

  /** One refresh that comes far too soon, or far too late. */
  stumble(gap: number) {
    this.now += gap;
    this.rhythm.isDue(this.now);
  }
}

const settled = (screen: Screen, hertz: number, cost: number) => {
  screen.play(hertz, cost);

  return screen.play(hertz, cost);
};

describe("the rhythm of the pictures", () => {
  it.each([
    [30, 30],
    [60, 60],
    [75, 75],
    [90, 90],
    [120, 120],
    [144, 144],
    [165, 165],
    [240, 120],
    [360, 90],
  ])("shows on a screen with %d Hz %d cheap pictures a second", (hertz, pictures) => {
    expect(settled(new Screen(new Rhythm()), hertz, 1)).toBe(pictures);
  });

  it.each([
    [60, 9, 60],
    [60, 14, 30],
    [60, 500, 2],
    [90, 9, 45],
    [120, 6, 60],
    [120, 12, 30],
    [144, 6, 72],
    [144, 12, 36],
    [240, 6, 60],
    [240, 12, 30],
  ])("on %d Hz, with pictures of %d ms, shows %d in a second", (hertz, cost, pictures) => {
    expect(settled(new Screen(new Rhythm()), hertz, cost)).toBe(pictures);
  });

  it("does not change back and forth", () => {
    const rhythm = new Rhythm();
    const screen = new Screen(rhythm);

    screen.play(120, 6);

    const seen = new Set<number>();

    for (let index = 0; index < 200; index += 1) {
      screen.play(120, index % 2 ? 6.5 : 5.5, 0.02);
      seen.add(rhythm.every);
    }

    expect([...seen]).toEqual([2]);
  });

  it("speeds up again once pictures are cheap", () => {
    const screen = new Screen(new Rhythm());

    screen.play(60, 25);

    expect(settled(screen, 60, 1)).toBe(60);
  });

  it.each([1, 6, 9, 10])("is not thrown off by an odd refresh, with pictures of %d ms", (cost) => {
    const screen = new Screen(new Rhythm());

    screen.play(60, cost);

    for (const gap of [3, 1, 900, 3]) screen.stumble(gap);

    expect(screen.play(60, cost)).toBeGreaterThanOrEqual(59);
  });

  it.each([
    [120, 60],
    [60, 120],
    [240, 60],
    [60, 144],
  ])("follows a window that moves from %d Hz to %d Hz", (from, to) => {
    const screen = new Screen(new Rhythm());

    screen.play(from, 4);

    expect(settled(screen, to, 4)).toBe(to);
  });

  it("finds 60 again after a fast screen where that was too much work", () => {
    const screen = new Screen(new Rhythm());

    screen.play(120, 9);

    expect(settled(screen, 60, 8)).toBe(60);
  });
});
