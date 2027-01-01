import sharp from "sharp";
import { describe, expect, test } from "vitest";

import { paint, rangeOf, shadeAt } from "./paint";

/** A picture that goes from black on the left to white on the right. */
const ramp = (width: number, height: number) => {
  const pixels = Buffer.alloc(width * height * 3, 0).map((_, at) => {
    return Math.round(((Math.floor(at / 3) % width) / (width - 1)) * 255);
  });

  return sharp(pixels, { raw: { width, height, channels: 3 } })
    .png()
    .toBuffer();
};

async function colorsOf(picture: Buffer) {
  const { data, info } = await sharp(picture)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const at = (x: number, y: number) => {
    const from = (y * info.width + x) * 3;

    return `#${data.subarray(from, from + 3).toString("hex")}`;
  };

  return {
    at,
    width: info.width,
    height: info.height,
    all: new Set(
      Array.from({ length: info.width * info.height }, (_, index) =>
        at(index % info.width, Math.floor(index / info.width)),
      ),
    ),
  };
}

describe("a painting", () => {
  test("has the colors of dawn and no other one", async () => {
    const { all, at } = await colorsOf(
      await paint(await ramp(320, 180), { width: 160, height: 90 }),
    );

    expect([...all].sort()).toEqual(
      [
        "#120726",
        "#1d1238",
        "#341576",
        "#7d4cc4",
        "#c0439f",
        "#ff5c9f",
        "#ff9a5c",
        "#ffd447",
        "#fff3dc",
      ].sort(),
    );

    expect(at(0, 45)).toBe("#120726");
    expect(at(159, 45)).toBe("#fff3dc");
  });

  test("swaps light and dark when its author asks for that", async () => {
    const look = { width: 160, height: 90, invert: true };
    const { at } = await colorsOf(await paint(await ramp(320, 180), look));

    expect([at(0, 45), at(159, 45)]).toEqual(["#fff3dc", "#120726"]);
  });

  test("keeps the shape of a picture that has no height of its own", async () => {
    const { width, height } = await colorsOf(await paint(await ramp(800, 200), { width: 336 }));

    expect([width, height]).toEqual([336, 84]);
  });

  test("of an empty picture is dark, and no error", async () => {
    const white = sharp({ create: { width: 40, height: 40, channels: 3, background: "#ffffff" } });
    const { all } = await colorsOf(await paint(await white.png().toBuffer(), { width: 20 }));

    expect([...all].every((color) => ["#120726", "#1d1238"].includes(color))).toBe(true);
  });
});

test("a few bright dots do not decide the contrast of a whole picture", () => {
  const light = new Uint8Array(1000).map((_, at) => (at < 5 ? 255 : 50 + (at % 100)));

  expect(rangeOf(light)).toEqual([51, 149]);
});

test("no light is outside of the colors, wherever it stands", () => {
  for (let at = 0; at < 16; at += 1) {
    expect(shadeAt(at % 4, Math.floor(at / 4), 0)).toBe(0);
    expect(shadeAt(at % 4, Math.floor(at / 4), 1)).toBe(8);
  }
});
