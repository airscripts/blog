import { feather } from "./feather";
import { oval, polygon, type Shape, tube } from "./shapes";
import { CENTER, drawSprite, FEET, type Material, type SpritePart } from "./sprite";

const X = CENTER;
const Y = FEET;

const plate = (left: number, top: number, right: number, bottom: number): Shape =>
  polygon([
    [X + left, Y + top],
    [X + right, Y + top],
    [X + right, Y + bottom],
    [X + left, Y + bottom],
  ]);

/** A wheel around a hole. TURN moves it on, in teeth, so that two of them fit together. */
const gear = (
  group: string,
  material: Material,
  {
    x,
    y,
    radius,
    teeth,
    turn = 0,
  }: Record<"x" | "y" | "radius" | "teeth", number> & { turn?: number },
): SpritePart[] => [
  ...Array.from({ length: teeth }, (_, tooth): SpritePart => {
    const angle = ((tooth + turn) / teeth) * Math.PI * 2;
    const reach = (far: number, wide: number): [number, number, number] => [
      X + x + Math.cos(angle) * radius * far,
      Y + y + Math.sin(angle) * radius * far,
      radius * wide,
    ];

    return { material, group, shape: tube([reach(0.6, 0.26), reach(1.08, 0.23)]) };
  }),
  { material, group, shape: oval(X + x, Y + y, radius * 0.86, radius * 0.86) },
  {
    material: "white",
    group,
    shape: oval(X + x, Y + y, radius * 0.46, radius * 0.46),
    within: true,
  },
  { material: "dark", group, shape: oval(X + x, Y + y, radius * 0.3, radius * 0.3), within: true },
];

/** What stands beside a post without a cover. */
const SIGNS = {
  gears: [
    ...gear("small", "body", { x: 6.4, y: -22.2, radius: 5.4, teeth: 6, turn: 0.75 }),
    ...gear("large", "gold", { x: -4.2, y: -11.6, radius: 8.6, teeth: 8, turn: 0.5 }),
  ],

  feather: feather(),

  talk: [
    { material: "gold", group: "back", shape: plate(-3, -25, 14, -12) },
    {
      material: "gold",
      group: "back",
      shape: polygon([
        [X + 6, Y - 13],
        [X + 12, Y - 13],
        [X + 12, Y - 7],
      ]),
    },
    { material: "body", group: "front", shape: plate(-14, -18, 6, -5) },
    {
      material: "body",
      group: "front",
      shape: polygon([
        [X - 11, Y - 6],
        [X - 4, Y - 6],
        [X - 11, Y],
      ]),
    },
    { material: "white", group: "front", shape: oval(X - 9, Y - 11.5, 1.6, 1.6), within: true },
    { material: "white", group: "front", shape: oval(X - 4, Y - 11.5, 1.6, 1.6), within: true },
    { material: "white", group: "front", shape: oval(X + 1, Y - 11.5, 1.6, 1.6), within: true },
  ],
} satisfies Record<string, readonly SpritePart[]>;

export type Sign = keyof typeof SIGNS;

/** The size of a sign, in its own pixels. */
const SIZE = 48;

export function paintSign(canvas: HTMLCanvasElement, sign: Sign, night: number) {
  canvas.width = SIZE;
  canvas.height = SIZE;

  drawSprite(canvas.getContext("2d")!, SIGNS[sign], SIZE / 2, SIZE - 1, 1.5, night);
}
