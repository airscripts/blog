import { type Color, pack, parse, tint } from "./color";
import type { Shape } from "./shapes";
import { stamp } from "./stamp";

/** Each material: five tones from light to dark, then the outline. */
const MATERIALS = {
  body: ["#ffb3d3", "#ff7fb3", "#ff5c9f", "#e04088", "#b52a75", "#5c1350"],
  gold: ["#fff6c4", "#ffe682", "#ffd447", "#ffb52e", "#e88a22", "#7a3012"],
  fire: ["#ffd077", "#ffae42", "#ff8c2b", "#e8651f", "#bd4520", "#6b2014"],
  dark: ["#3a2466", "#2b1a50", "#1d1238", "#1d1238", "#120726", "#120726"],
  white: ["#ffffff", "#ffffff", "#ffffff", "#f3e8f5", "#dccbe6", "#1d1238"],
  shell: ["#ffffff", "#fff6ee", "#ffeadf", "#f7cfd6", "#d9a3c4", "#5a2a6e"],
  stone: ["#f3dcf0", "#cfaed8", "#a883bd", "#7f5c9c", "#5d3f7c", "#2a1350"],
  bark: ["#f2b98f", "#d08a68", "#a9614f", "#824447", "#5f2e42", "#2f1433"],
  ring: ["#ffe9c9", "#ffdcb0", "#f7c594", "#e0a079", "#b9755f", "#5f2e42"],
  wing: ["#d3a6ee", "#a673dd", "#7d4cc4", "#5f36a4", "#452585", "#1c0c42"],
} as const;

export type Material = keyof typeof MATERIALS;

/** How far each tone leans towards violet at night. The lightest one stays as a rim. */
const COOLING = [0.04, 0.16, 0.2, 0.26, 0.32, 0.3] as const;
const VIOLET: Color = parse("#4a2a9c");
const STEPS = 12;

const OUTLINE = 5;

/** The stage on which a sprite is described, with room around it. */
const WIDTH = 104;
const HEIGHT = 66;
const ROOM = 18;

/** The ground on that stage, and its middle. */
export const FEET = 62;
export const CENTER = WIDTH / 2;

export interface SpritePart {
  material: Material;
  shape: Shape;
  /** Parts of one group are lit as one body. */
  group: string;
  /** Whether it is painted only on what its group already covers, like a spot on a shell. */
  within?: boolean;
}

type Tones = readonly number[];

const palettes = new Map<number, Record<Material, Tones>>();

function palette(night: number): Record<Material, Tones> {
  const step = Math.round(night * STEPS);
  const known = palettes.get(step);

  if (known) return known;

  const colors = {} as Record<Material, Tones>;

  for (const name of Object.keys(MATERIALS) as Material[]) {
    colors[name] = MATERIALS[name].map((tone, index) =>
      pack(tint(parse(tone), VIOLET, (step / STEPS) * COOLING[index]!)),
    );
  }

  palettes.set(step, colors);

  return colors;
}

/** Draws PARTS with their feet on GROUND around X, SCALE cells for each unit of the stage. */
export function drawSprite(
  context: CanvasRenderingContext2D,
  parts: readonly SpritePart[],
  x: number,
  ground: number,
  scale: number,
  night = 0,
) {
  const width = Math.ceil((WIDTH + ROOM * 2) * scale);
  const height = Math.ceil((HEIGHT + ROOM) * scale);

  if (width <= 2 || height <= 2) return;

  const size = width * height;
  const materials: (Material | undefined)[] = new Array(size);
  const groups = new Uint8Array(size);
  const names = ["", ...new Set(parts.map((part) => part.group))];

  for (const { material, shape, group, within } of parts) {
    const id = names.indexOf(group);

    const [left, top, right, bottom] = shape.box.map((side) => (side + ROOM) * scale) as [
      number,
      number,
      number,
      number,
    ];

    const lastX = Math.min(width - 2, Math.ceil(right));
    const lastY = Math.min(height - 2, Math.ceil(bottom));

    for (let y = Math.max(1, Math.floor(top)); y <= lastY; y += 1) {
      for (let x = Math.max(1, Math.floor(left)); x <= lastX; x += 1) {
        const at = y * width + x;

        if (within && groups[at] !== id) continue;
        if (!shape.contains((x + 0.5) / scale - ROOM, (y + 0.5) / scale - ROOM)) continue;

        materials[at] = material;
        groups[at] = id;
      }
    }
  }

  // How far each cell lies from the lit edge and from the shaded edge of its own group.
  const fromLight = new Float32Array(size);
  const fromShade = new Float32Array(size);

  const depth = (depths: Float32Array, at: number, next: number) =>
    groups[next] === groups[at] ? depths[next]! : 0;

  for (let at = width; at < size; at += 1) {
    if (!groups[at]) continue;

    const above = depth(fromLight, at, at - width) + depth(fromLight, at, at - width + 1);

    fromLight[at] = 1 + above / 2;
  }

  for (let at = size - width - 1; at >= 0; at -= 1) {
    if (!groups[at]) continue;

    const below = depth(fromShade, at, at + width) + depth(fromShade, at, at + width - 1);

    fromShade[at] = 1 + below / 2;
  }

  const colors = palette(night);

  const toneAt = (at: number) => {
    const thickness = fromLight[at]! + fromShade[at]!;
    const down = fromLight[at]! / thickness;

    if (thickness <= 3.4) return 2;
    if (down < 0.15) return 0;
    if (down < 0.33) return 1;
    if (down < 0.64) return 2;

    return down < 0.85 ? 3 : 4;
  };

  const colorAt = (at: number): number => {
    const material = materials[at];
    const around = [at + width, at - width, at + 1, at - 1];

    if (!material) {
      const next = around.find((next) => materials[next]);

      return next === undefined ? 0 : colors[materials[next]!][OUTLINE]!;
    }

    const isCovered = around.some((next) => groups[next]! > groups[at]!);
    const isPlain = material === "white" || material === "dark";

    if (isCovered && !isPlain) return colors[material][OUTLINE]!;

    return colors[material][toneAt(at)]!;
  };

  const image = new ImageData(width, height);
  const pixels = new Uint32Array(image.data.buffer);

  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) pixels[y * width + x] = colorAt(y * width + x);
  }

  stamp(context, image, x - width / 2, ground - (FEET + ROOM) * scale);
}
