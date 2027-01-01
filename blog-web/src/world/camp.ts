import { oval, polygon, tube } from "./shapes";
import { CENTER, FEET, type Material, type SpritePart } from "./sprite";

const X = CENTER;
const Y = FEET;

type Corner = readonly [x: number, y: number];

const sheet = (
  material: Material,
  group: string,
  corners: readonly Corner[],
  within = false,
): SpritePart => ({
  material,
  group,
  within,
  shape: polygon(corners.map(([x, y]) => [X + x, Y + y] as const)),
});

const stick = (
  material: Material,
  group: string,
  ...joints: [number, number, number][]
): SpritePart => ({
  material,
  group,
  shape: tube(joints.map(([x, y, radius]) => [X + x, Y + y, radius] as const)),
});

/** A tent that stands open, with a light inside. */
export const tent: readonly SpritePart[] = [
  stick("gold", "line", [-34, -30, 0.5], [-50, 0, 0.5]),
  stick("gold", "line", [2, -37, 0.5], [30, 0, 0.5]),
  sheet("wing", "side", [
    [0, -36],
    [-34, -31],
    [-44, 0],
    [-20, 0],
  ]),
  sheet(
    "body",
    "side",
    [
      [-12, -35],
      [-20, -34],
      [-36, 0],
      [-29, 0],
    ],
    true,
  ),
  sheet("wing", "front", [
    [0, -37],
    [-21, 0],
    [22, 0],
  ]),
  sheet(
    "dark",
    "front",
    [
      [0, -27],
      [-9, 0],
      [11, 0],
    ],
    true,
  ),
  { material: "gold", group: "lamp", shape: oval(X + 1, Y - 12, 2.6, 3.2) },
  stick("gold", "lamp", [1, -18, 0.5], [1, -14, 0.5]),
  sheet("gold", "flap", [
    [0, -28],
    [11, 0],
    [17, 0],
    [7, -17],
  ]),
  stick("stone", "pole", [-2, -33, 0.9], [3, -43, 0.9]),
  stick("stone", "pole", [2, -33, 0.9], [-3, -43, 0.9]),
];

/** A stump for a desk, with its rings on top, its roots, and the cracks of its bark. */
export const desk: readonly SpritePart[] = [
  stick("bark", "stump", [-7, -5, 2.6], [-12, -0.6, 1.5]),
  stick("bark", "stump", [7, -5, 2.6], [12, -0.6, 1.5]),
  stick("bark", "stump", [1, -5, 2.6], [2, -0.4, 1.8]),
  sheet("bark", "stump", [
    [-9, -13],
    [9, -13],
    [9.6, -1],
    [-9.6, -1],
  ]),
  ...[-5.5, -1.5, 3, 6].map((x, index): SpritePart => ({
    ...stick("dark", "stump", [x, -11, 0.45], [x + (index % 2 ? 0.8 : -0.6), -4 + index, 0.45]),
    within: true,
  })),
  { material: "ring", group: "top", shape: oval(X, Y - 13.4, 10.4, 3) },
  { material: "bark", group: "top", within: true, shape: oval(X, Y - 13.4, 6.6, 1.7) },
  { material: "ring", group: "top", within: true, shape: oval(X, Y - 13.4, 5, 1.1) },
];

/** Logs, and stones around them. */
export const hearth: readonly SpritePart[] = [
  stick("bark", "log", [-9.5, -2, 2.1], [6.5, -6.5, 1.8]),
  { material: "ring", group: "end", shape: oval(X - 10, Y - 2, 1.5, 2) },
  stick("bark", "other", [9.5, -2, 2.1], [-6.5, -6.5, 1.8]),
  { material: "ring", group: "other end", shape: oval(X + 10, Y - 2, 1.5, 2) },
  ...[-12, -6.4, -0.6, 5.2, 11.4].map((x, index): SpritePart => ({
    material: "stone",
    group: `stone ${index}`,
    shape: oval(X + x, Y - 1.5 + (index % 2) * 0.6, 3.2 - (index % 2) * 0.5, 2.5),
  })),
];
