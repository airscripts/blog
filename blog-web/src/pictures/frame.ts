import { readFileSync } from "node:fs";
import sharp from "sharp";

const LOGO = "../blog-assets/brand/svg/blog-app-icon.svg";
const LOGO_SIZE = 132;

/** Enlarges PAINTING so many TIMES without blurring a pixel, and puts the logo in its corner. */
export async function frame(painting: Buffer, times: number): Promise<Buffer> {
  const { width, height } = await sharp(painting).metadata();
  const logo = await sharp(readFileSync(LOGO)).resize(LOGO_SIZE).png().toBuffer();

  return sharp(painting)
    .resize(width * times, height * times, { kernel: "nearest" })
    .composite([{ input: logo, gravity: "southeast" }])
    .png({ palette: true })
    .toBuffer();
}
