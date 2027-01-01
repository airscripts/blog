import { isDithered } from "./brush";
import { blend, pack, parse, tint } from "./color";
import { clamp, ease, mix, noise } from "./math";
import { createCanvas } from "./stamp";
import { type Easel, isIn, type View } from "./view";

/** The sky has this many bands, which meet in a checkerboard. */
const BANDS = 9;

/** The seas of the moon: where they lie on it, and how wide they are. */
const SEAS = [
  [-0.34, -0.18, 0.2],
  [0.3, 0.26, 0.25],
  [0.12, -0.5, 0.12],
  [-0.2, 0.5, 0.14],
  [0.55, -0.2, 0.09],
  [-0.05, 0.12, 0.07],
] as const;

export interface Place {
  x: number;
  y: number;
}

/** Where the sun and the moon stand, and how large they are. */
export interface Lights {
  radius: number;
  sun: Place;
  moon: Place;
}

export function paintSky({ width, height, colors }: Easel): HTMLCanvasElement {
  const context = createCanvas(width, height);
  const image = context.createImageData(width, height);
  const pixels = new Uint32Array(image.data.buffer);
  const stops = [colors.top, colors.mid, colors.low].map(parse);

  const inkOf = (band: number) => {
    const level = (band / BANDS) * 2;
    const from = Math.min(1, Math.floor(level));

    return pack(tint(stops[from]!, stops[from + 1]!, level - from));
  };

  const inks = Array.from({ length: BANDS + 1 }, (_, band) => inkOf(band));

  for (let y = 0; y < height; y += 1) {
    const at = clamp(y / (height * 0.8)) * BANDS;
    const meets = clamp(((at % 1) - 0.5) * 1.5 + 0.5);

    // Along a row only two pixels take turns.
    const [even, odd] = [0, 1].map(
      (x) => inks[Math.min(BANDS, Math.floor(at) + (isDithered(meets, x, y) ? 1 : 0))]!,
    );

    for (let x = 0; x < width; x += 1) pixels[y * width + x] = x & 1 ? odd! : even!;
  }

  context.putImageData(image, 0, 0);

  return context.canvas;
}

/** What leaves sinks on the right while what comes climbs from the left. RISE says how high they
 * stand, and TO_NIGHT which of the two is coming. */
export function placeLights(view: View, rise: number, toNight: boolean): Lights {
  const { width, height, narrow, night, title } = view;
  const widest = width * (narrow ? 0.145 : 0.085);
  const radius = Math.max(14, Math.round(Math.min(height * 0.125, widest)));

  const x = width * (narrow ? 0.8 : 0.84);
  // Words end above the disc, which is as bright as they are at night. Beside them is room only on a
  // wide screen.
  const free = narrow && title ? title.bottom + radius : 0;
  const y = Math.max(height * rise, free);

  const turned = toNight ? night : 1 - night;
  const out = ease(turned * 1.55);
  const into = (ease(clamp(turned * 1.55 - 0.55)) * Math.PI) / 2;

  const leaving = {
    x: x + Math.sin(out * 1.3) * width * 0.09,
    y: mix(y, height * 1.12, out ** 1.5),
  };

  const coming = {
    x: mix(-radius, x, Math.sin(into) ** 1.2),
    y: mix(height, y, Math.sin(into)),
  };

  const round = (place: Place) => ({ x: Math.round(place.x), y: Math.round(place.y) });

  return {
    radius,
    sun: round(toNight ? leaving : coming),
    moon: round(toNight ? coming : leaving),
  };
}

/** A halo in two clean rings. */
function drawHalo(
  { brush }: View,
  { x, y }: Place,
  radius: number,
  color: string,
  opacity: number,
) {
  brush.faded(opacity, () => {
    brush.disc(x, y, Math.round(radius * 1.62), color);
    brush.disc(x, y, Math.round(radius * 1.3), color);
  });
}

function drawStars({ brush, width, height, night, title }: View, time: number) {
  const count = width / 2.2;

  for (let star = 0; star < count; star += 1) {
    // They come out one after the other.
    if (noise(star + 9) > (night - 0.3) * 1.5) continue;

    const x = noise(star + 1) * width;
    const y = noise(star + 77) * height * 0.66;

    if (isIn(title, x, y)) continue;

    const twinkle = Math.sin(time * 2 + star * 1.7);

    brush.color = twinkle > 0.6 ? "#ffffff" : twinkle > -0.3 ? "#cbb8ff" : "#7a5bc0";
    brush.dot(x, y);

    if (star % 9 !== 0 || twinkle <= 0.2) continue;

    brush.dot(x - 1, y, 3);
    brush.dot(x, y - 1, 1, 3);

    if (twinkle > 0.85) {
      brush.dot(x - 2, y, 5);
      brush.dot(x, y - 2, 1, 5);
    }
  }
}

function drawSun(view: View, { radius, sun }: Lights, time: number) {
  const { brush, colors } = view;
  const { x, y } = sun;

  drawHalo(view, sun, radius, colors.sun, 0.22);
  brush.color = colors.sun;

  for (let ray = 0; ray < 16; ray += 1) {
    const angle = (ray / 16) * Math.PI * 2 + time * 0.12;
    const from = radius * 1.22 + (Math.sin(time * 2.4 + ray * 1.6) + 1) * 1.6;
    const thick = radius < 20 ? 1 : 2;
    const length = Math.max(ray % 2 ? 2 : 4, (ray % 2 ? 0.13 : 0.26) * radius);

    for (let step = 0; step < length; step += 1) {
      brush.dot(
        x + Math.cos(angle) * (from + step),
        y + Math.sin(angle) * (from + step),
        thick,
        thick,
      );
    }
  }

  brush.disc(x, y, radius, blend(colors.sun, colors.low, 0.55));
  brush.disc(x, y, Math.round(radius * 0.91), colors.sun);

  brush.disc(
    Math.round(x + radius * 0.12),
    Math.round(y - radius * 0.14),
    Math.round(radius * 0.66),
    blend(colors.sun, "#ffffff", 0.4),
  );
}

function drawMoon(view: View, { radius, moon }: Lights) {
  const { brush } = view;
  const { x, y } = moon;

  drawHalo(view, moon, radius, "#b99bff", 0.14);
  brush.disc(x, y, radius, "#d9b9e2");

  brush.disc(
    Math.round(x + radius * 0.1),
    Math.round(y - radius * 0.08),
    Math.round(radius * 0.9),
    "#fff3dc",
  );

  for (const [across, down, size] of SEAS) {
    const wide = Math.max(1, Math.round(size * radius));
    const left = Math.round(x + across * radius);
    const top = Math.round(y + down * radius);

    brush.disc(left, top, wide, "#c9a5d6");
    brush.disc(left - 1, top + 1, Math.max(1, wide - 1), "#e8cbe2");
  }
}

export function drawLights(view: View, lights: Lights, time: number) {
  if (view.night > 0.3) drawStars(view, time);
  if (view.night < 1) drawSun(view, lights, time);
  if (view.night > 0.05) drawMoon(view, lights);
}
