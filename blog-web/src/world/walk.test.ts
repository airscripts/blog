import { describe, expect, it } from "vitest";

import { STEP } from "./raptor/leg";
import { Walk } from "./walk";

const FRAME = 1 / 60;

function walk(goal: number, seconds: number, frame = FRAME) {
  const pyro = new Walk(0);
  const steps: { at: number; phase: number; stride: number }[] = [];

  for (let time = 0; time <= seconds; time += frame) {
    pyro.to(goal, time);
    steps.push({ at: pyro.at, phase: pyro.phase, stride: pyro.stride });
  }

  return steps;
}

describe("the walk to the egg", () => {
  it("arrives and stands still, on any screen", () => {
    for (const frame of [1 / 30, FRAME, 1 / 120]) {
      const end = walk(200, 8, frame).at(-1)!;

      expect(Math.abs(end.at - 200)).toBeLessThan(1);
      expect(end.stride).toBe(0);
    }
  });

  it("never holds a foot in the air: the legs turn at one pace until it stands", () => {
    const steps = walk(200, 8);

    for (const [index, step] of steps.entries()) {
      if (index === 0 || step.stride === 0) continue;

      expect(step.phase - steps[index - 1]!.phase).toBeCloseTo(9 * FRAME);
    }
  });

  it("moves the body only as far as the foot on the ground", () => {
    const steps = walk(200, 8);

    for (const [index, step] of steps.entries()) {
      if (index === 0) continue;

      const before = steps[index - 1]!;
      const foot = ((step.phase - before.phase) * STEP * step.stride) / Math.PI;

      expect(step.at - before.at).toBeCloseTo(foot);
    }
  });

  it("does not jump ahead after a pause", () => {
    const pyro = new Walk(0);

    pyro.to(200, 0);
    pyro.to(200, 60);

    expect(pyro.at).toBeLessThan(12);
  });
});
