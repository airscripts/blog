import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

/** A post with a cover, one with code, and every other kind of page. */
const PAGES = [
  "/",
  "/archives/",
  "/subscribe/",
  "/topics/life/",
  "/posts/life/why-i-grew-my-hair-after-10-years/",
  "/posts/foss/building-anally-fast-stuff/",
  "/offline/",
  "/not-here/",
];
const WIDTHS = [320, 390, 768, 1024, 1440, 2560];

for (const path of PAGES) {
  for (const theme of ["light", "dark"] as const) {
    test(`${path} has no WCAG 2.2 AA violations in ${theme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
      await page.goto(path);

      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
        .analyze();

      expect(violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)])).toEqual(
        [],
      );
    });
  }

  test(`${path} never scrolls sideways`, async ({ page }) => {
    await page.goto(path);

    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });

      const overflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth - document.documentElement.clientWidth;
      });

      expect(overflow, `${width}px`).toBeLessThanOrEqual(0);
    }
  });
}

test("a page below 320 pixels scrolls and is not squeezed", async ({ page }) => {
  await page.setViewportSize({ width: 280, height: 640 });
  await page.goto("/");

  const box = await page.locator("body").boundingBox();

  expect(box?.width).toBe(320);
});

/** The different sizes of the boxes that SELECTOR finds. */
const sizesOf = (page: Page, selector: string) =>
  page.locator(selector).evaluateAll((boxes) => [
    ...new Set(
      boxes.map((box) => {
        const { width, height } = box.getBoundingClientRect();

        return `${Math.round(width)}x${Math.round(height)}`;
      }),
    ),
  ]);

test("what repeats has one size, whatever it holds", async ({ page }) => {
  for (const [path, box] of [
    ["/", ".entry"],
    ["/", ".outpost"],
    ["/archives/", ".entry"],
    ["/archives/", ".outpost"],
    ["/archives/", ".chip"],
    ["/subscribe/", ".feeds li"],
    ["/posts/foss/building-anally-fast-stuff/", ".next a"],
    ["/posts/foss/building-anally-fast-stuff/", "footer .shares li"],
  ] as const) {
    await page.goto(path);

    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      expect(await sizesOf(page, box), `${box} of ${path} at ${width}px`).toHaveLength(1);
    }
  }
});

test("every control is large enough for a finger", async ({ page }) => {
  for (const path of [
    "/",
    "/archives/",
    "/subscribe/",
    "/posts/foss/building-anally-fast-stuff/",
  ]) {
    await page.goto(path);

    const small = await page
      .locator(
        "main :is(a, button, summary, input):visible, .bar a, .bar button, .footer a, .totop",
      )
      .evaluateAll((controls) =>
        controls
          .filter((control) => {
            const { width, height } = control.getBoundingClientRect();

            // The whole entry of a list leads to its post.
            if (control.closest(".entry, .lead")) return false;

            // A link in a line of text is as high as the line.
            if (control.closest(".prose, header p") && !control.matches(".button")) return false;

            return height < 44 || width < 44;
          })
          .map((control) => control.textContent?.trim() || control.id || control.className),
      );

    expect(small, path).toEqual([]);
  }
});

test("the theme follows the system until the visitor chooses, and then stays", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");

  const root = page.locator("html");

  await expect(root).toHaveAttribute("data-theme", "night");
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await expect(root).toHaveAttribute("data-theme", "day");

  await page.getByRole("button", { name: "Switch To Night" }).click();
  await expect(root).toHaveAttribute("data-theme", "night");

  await page.goto("/archives/");
  await expect(root).toHaveAttribute("data-theme", "night");
  await expect(page.getByRole("button", { name: "Switch To Day" })).toBeVisible();
});

test("the browser blocks nothing that the pages need", async ({ page }) => {
  const problems: string[] = [];

  page.on("pageerror", ({ message }) => problems.push(message));
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });

  for (const path of PAGES.filter((path) => path !== "/not-here/")) {
    await page.goto(path);
    await expect(page.locator("h1")).toBeVisible();
  }

  expect(problems).toEqual([]);
});
