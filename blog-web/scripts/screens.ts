/**
 * Takes the pictures that a phone or a computer shows before it installs the blog. Run it with
 * `pnpm screens` while `pnpm preview` runs, after a change of how the pages look.
 */
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const PHONE = { width: 412, height: 892 };
const COMPUTER = { width: 1280, height: 800 };

const SCREENS = [
  { name: "phone-home", path: "/", viewport: PHONE },
  { name: "phone-post", path: "/posts/foss/building-anally-fast-stuff/", viewport: PHONE },
  { name: "computer-home", path: "/", viewport: COMPUTER },
];

const base = process.argv[2] ?? "http://127.0.0.1:4321";
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });

for (const { name, path, viewport } of SCREENS) {
  const page = await browser.newPage({
    viewport,
    deviceScaleFactor: viewport === PHONE ? 2 : 1,
    hasTouch: viewport === PHONE,
    colorScheme: "light",
  });

  await page.goto(new URL(path, base).href);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1500);

  await page.screenshot({
    path: fileURLToPath(new URL(`../public/images/screens/${name}.png`, import.meta.url)),
  });

  await page.close();
}

await browser.close();
