import { expect, type Page, test } from "@playwright/test";

import { sizesOf } from "./boxes";
import { LONG_POST } from "./posts";

const SIZES = [
  { width: 320, height: 780 },
  { width: 390, height: 780 },
  { width: 1280, height: 720 },
];

// Twice the usual size of 16 pixels, as somebody sets it in the browser.
test.use({
  launchOptions: {
    args: ["--blink-settings=defaultFontSize=32,defaultFixedFontSize=32"],
    executablePath: process.env.CHROME_PATH,
  },
});

/** The words that reach over the side of the screen or of the box they are in. */
function cutOff(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const words = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    const found: string[] = [];

    while (words.nextNode()) {
      const text = words.currentNode;
      const element = text.parentElement!;

      // Hidden labels are not for the eye.
      if (!text.textContent?.trim() || element.closest(".hide, .bubble, noscript, pre, .feeds a"))
        continue;

      range.selectNodeContents(text);

      const { left, right, width } = range.getBoundingClientRect();
      const box = element.closest(".chip, a, button, main, .wrap")!;
      const edge = box?.getBoundingClientRect().right ?? innerWidth;

      if (width > 0 && (left < 0 || right > Math.min(innerWidth, edge) + 1)) {
        found.push(text.textContent.trim());
      }
    }

    return found;
  });
}

for (const path of ["/", "/archives/", "/subscribe/", "/topics/life/", LONG_POST, "/not-here/"]) {
  test(`${path} cuts no word off with text at 200 percent`, async ({ page }) => {
    await page.goto(path);

    for (const size of SIZES) {
      await page.setViewportSize(size);
      expect(await cutOff(page), `${size.width}px`).toEqual([]);

      const over = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );

      expect(over, `${size.width}px`).toBeLessThanOrEqual(0);
    }
  });
}

test("rows keep one size with text at 200 percent", async ({ page }) => {
  for (const [path, box] of [
    ["/", ".entry"],
    ["/archives/", ".entry"],
    ["/archives/", ".outpost"],
    ["/subscribe/", ".feeds li"],
  ] as const) {
    await page.goto(path);

    for (const size of SIZES) {
      await page.setViewportSize(size);
      expect(await sizesOf(page, box), `${box} of ${path} at ${size.width}px`).toHaveLength(1);
    }
  }
});
