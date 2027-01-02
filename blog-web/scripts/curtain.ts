/**
 * Draws the mask of the pixel curtain, which falls between two pages. The file
 * holds all frames one below the other: the first is empty, the last is full. Run it with
 * `pnpm curtain` after a change here.
 */
import { writeFileSync } from "node:fs";
import { crc32, deflateSync } from "node:zlib";
import { noise } from "../src/world/math.ts";

const FRAMES = 13;

/** Pixels across and down. The page repeats it to both sides, so it fits every screen. */
const COLUMNS = 32;
const ROWS = 48;

function chunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const frame = Buffer.alloc(8);

  frame.writeUInt32BE(data.length, 0);
  frame.writeUInt32BE(crc32(body), 4);

  return Buffer.concat([frame.subarray(0, 4), body, frame.subarray(4)]);
}

/** Where a browser softens a mask that it enlarges, this many dots for each pixel keep that to its edge. */
const DOTS = 4;

/** A picture with two colors, one of which is transparent, in one bit for each dot. */
function encode(columns: number, rows: number, isFilled: (x: number, y: number) => boolean) {
  const header = Buffer.alloc(13);

  header.writeUInt32BE(columns, 0);
  header.writeUInt32BE(rows, 4);
  header.set([1, 3, 0, 0, 0], 8);

  const lines = Array.from({ length: rows }, (_, y) => {
    // The first byte says that the line is stored as it is.
    const line = Buffer.alloc(1 + Math.ceil(columns / 8));

    for (let x = 0; x < columns; x += 1) {
      if (isFilled(x, y)) line[1 + (x >> 3)]! |= 128 >> (x & 7);
    }

    return line;
  });

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("PLTE", Buffer.alloc(6)),
    chunk("tRNS", Buffer.from([0, 255])),
    chunk("IDAT", deflateSync(Buffer.concat(lines), { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const image = encode(COLUMNS * DOTS, ROWS * FRAMES * DOTS, (dotX, dotY) => {
  const x = Math.floor(dotX / DOTS);
  const y = Math.floor(dotY / DOTS);
  const frame = Math.floor(y / ROWS);
  const row = y % ROWS;
  const falls = noise(x * 13 + row * 71) * 0.4 + (row / ROWS) * 0.6;

  return falls < frame / (FRAMES - 1);
});

writeFileSync(new URL("../src/assets/curtain.png", import.meta.url), image);
