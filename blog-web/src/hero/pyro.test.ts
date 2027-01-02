import { expect, it, vi } from "vitest";

import type { Landscape } from "../world/landscape";
import type { Pose } from "../world/raptor";
import { Pyro } from "./pyro";

const drawRaptor = vi.hoisted(() => vi.fn());

vi.mock("../world/raptor", () => ({ drawRaptor }));

const FRAME = 1 / 60;
const SECONDS = 60;

it("walks with its legs ahead, to the right and to the left", () => {
  const view = { width: 400, height: 200, unit: 1, ground: 150, night: 0, pace: 1, narrow: false };
  const tracks = { clear() {}, step() {}, update() {} };
  const pyro = new Pyro({ view, tracks } as unknown as Landscape);
  const ways = new Set<number>();
  let before = 0;

  for (let time = 0; time < SECONDS; time += FRAME) {
    pyro.update(FRAME);
    pyro.draw(time, false, undefined);

    const { phase, stride } = drawRaptor.mock.lastCall![4] as Required<Pose>;

    if (stride > 0.5) {
      expect(phase).toBeGreaterThan(before);
      ways.add(pyro.heading);
    }

    before = phase;
  }

  expect(ways).toEqual(new Set([1, -1]));
});
