import { mix } from "./math";

export type Color = readonly [red: number, green: number, blue: number];

/** Reads both forms used here: #rrggbb and rgb(r,g,b). */
export function parse(color: string): Color {
  if (color.startsWith("#")) {
    const value = Number.parseInt(color.slice(1), 16);

    return [value >> 16, (value >> 8) & 255, value & 255];
  }

  const [red = 0, green = 0, blue = 0] = (color.match(/\d+/g) ?? []).map(Number);

  return [red, green, blue];
}

export function tint([red, green, blue]: Color, towards: Color, amount: number): Color {
  return [
    Math.round(mix(red, towards[0], amount)),
    Math.round(mix(green, towards[1], amount)),
    Math.round(mix(blue, towards[2], amount)),
  ];
}

export function blend(from: string, to: string, amount: number): string {
  return `rgb(${tint(parse(from), parse(to), amount).join(",")})`;
}

/** One opaque pixel of image data. Every device that runs a browser stores it in this order. */
export function pack([red, green, blue]: Color): number {
  return ((255 << 24) | (blue << 16) | (green << 8) | red) >>> 0;
}
