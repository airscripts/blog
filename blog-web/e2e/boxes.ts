import type { Page } from "@playwright/test";

/** The different sizes of the boxes that SELECTOR finds. */
export const sizesOf = (page: Page, selector: string) =>
  page.locator(selector).evaluateAll((boxes) => [
    ...new Set(
      boxes.map((box) => {
        const { width, height } = box.getBoundingClientRect();

        return `${Math.round(width)}x${Math.round(height)}`;
      }),
    ),
  ]);
