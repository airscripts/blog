/**
 * Makes every icon of the blog, and the PNG files of the brand, from the drawings in
 * `blog-assets/brand/svg`. Run it with `pnpm icons` after a change of the logo.
 */
import { copyFile, readdir, readFile, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

const IMAGES = new URL("../public/images/", import.meta.url);
const DRAWINGS = new URL("../../blog-assets/brand/svg/", import.meta.url);
const EXPORTS = new URL("../../blog-assets/brand/png/", import.meta.url);

/** How large the PNG files of the brand are, in pixels. */
const EXPORT_SIZE = 1024;

/** Small icons have fewer cuts and no ground. A phone cuts its own shape out of the larger ones. */
const PICTURES = [
  { from: "blog-favicon.svg", to: "favicon-96x96.png", size: 96 },
  { from: "blog-app-icon.svg", to: "apple-touch-icon.png", size: 180 },
  { from: "blog-app-icon.svg", to: "web-app-manifest-192x192.png", size: 192 },
  { from: "blog-app-icon.svg", to: "web-app-manifest-512x512.png", size: 512 },
];

const ICO_SIZES = [16, 32, 48];

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const page = await browser.newPage();

async function paint(from: string, size: number): Promise<Buffer> {
  const drawing = await readFile(new URL(from, DRAWINGS), "base64");

  await page.setViewportSize({ width: size, height: size });

  await page.setContent(
    `<style>body { margin: 0 } img { display: block; width: 100vw }</style>
     <img src="data:image/svg+xml;base64,${drawing}">`,
  );

  await page.evaluate(() => document.images[0]!.decode());

  return page.screenshot({ omitBackground: true });
}

/** An ICO file: a header, a line of 16 bytes for each picture, then the pictures as PNG. */
function toIco(pictures: { size: number; data: Buffer }[]): Buffer {
  const header = Buffer.alloc(6 + pictures.length * 16);

  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pictures.length, 4);

  let offset = header.length;

  pictures.forEach(({ size, data }, index) => {
    const at = 6 + index * 16;

    header.writeUInt8(size, at);
    header.writeUInt8(size, at + 1);
    header.writeUInt16LE(1, at + 4);
    header.writeUInt16LE(32, at + 6);
    header.writeUInt32LE(data.length, at + 8);
    header.writeUInt32LE(offset, at + 12);

    offset += data.length;
  });

  return Buffer.concat([header, ...pictures.map(({ data }) => data)]);
}

for (const { from, to, size } of PICTURES) {
  await writeFile(new URL(to, IMAGES), await paint(from, size));
}

const small: { size: number; data: Buffer }[] = [];

for (const size of ICO_SIZES) small.push({ size, data: await paint("blog-favicon.svg", size) });

await writeFile(new URL("favicon.ico", IMAGES), toIco(small));
await copyFile(new URL("blog-favicon.svg", DRAWINGS), new URL("favicon.svg", IMAGES));

for (const file of await readdir(DRAWINGS)) {
  await writeFile(new URL(file.replace(".svg", ".png"), EXPORTS), await paint(file, EXPORT_SIZE));
}

await browser.close();
