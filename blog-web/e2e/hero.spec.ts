import { expect, test } from "@playwright/test";

const theme = "html[data-theme]";

test.use({ colorScheme: "light" });

test("Pyro answers when it is poked", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Say Hello To Pyro" }).click();

  await expect(page.locator(".bubble")).toHaveClass(/\bon\b/);
  await expect(page.getByRole("status").last()).toHaveText("Dear diary.");

  await page.getByRole("button", { name: "Say Hello To Pyro" }).click();
  await expect(page.getByRole("status").last()).toHaveText("Day 24,000,000,000.");
});

test("the page follows the sun only once it has set", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Switch To Night" }).click();

  await expect(page.locator(theme)).toHaveAttribute("data-theme", "day");
  await expect(page.locator(theme)).toHaveAttribute("data-theme", "night", { timeout: 9000 });

  await page.reload();
  await expect(page.locator(theme)).toHaveAttribute("data-theme", "night");
});

test("a second click calls the sun back", async ({ page }) => {
  await page.goto("/");

  const button = page.getByRole("button", { name: "Switch To Night" });

  await button.click();
  await button.click();
  await page.waitForTimeout(2500);

  await expect(page.locator(theme)).toHaveAttribute("data-theme", "day");
});

test("less motion during a sunset ends it at once", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Switch To Night" }).click();
  await page.waitForTimeout(300);
  await page.emulateMedia({ reducedMotion: "reduce" });

  await expect(page.locator(theme)).toHaveAttribute("data-theme", "night", { timeout: 1500 });
});

test.describe("a finger", () => {
  test.use({ hasTouch: true, isMobile: true, contextOptions: { reducedMotion: "reduce" } });

  for (const [name, path, link] of [
    ["button", "/", ".more .button"],
    ["way to share", "/posts/foss/awesome-steam-deck/", ".side + .prose ~ footer .shares a"],
    ["neighbor of a post", "/posts/foss/awesome-steam-deck/", ".next a"],
  ] as const) {
    test(`presses a ${name} down`, async ({ page }) => {
      await page.goto(path);

      const pressed = page.locator(link).first();

      await pressed.hover();
      await page.mouse.down();
      await expect(pressed).toHaveCSS("translate", "0px 2px");

      // Letting go elsewhere opens nothing.
      await page.mouse.move(0, 0);
      await page.mouse.up();
    });
  }
});

test("no browser lays a colored box over what one touches", async ({ page }) => {
  await page.goto("/");

  const color = await page
    .locator(".entry a")
    .first()
    .evaluate((link) => getComputedStyle(link).getPropertyValue("-webkit-tap-highlight-color"));

  // Only some browsers know this at all.
  expect(["", "rgba(0, 0, 0, 0)"]).toContain(color);
});

test.describe("with less motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("the picture follows when a late font changes the height of the page", async ({ page }) => {
    await page.route("**/*.woff2", async (route) => {
      await new Promise((done) => setTimeout(done, 900));
      await route.continue();
    });

    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);

    const heights = () =>
      page.evaluate(() => {
        const heightOf = (name: string) => document.querySelector(name)!.clientHeight;

        return Math.abs(heightOf(".landscape") - heightOf(".hero"));
      });

    // The picture ends with a whole pixel of its own, which is two of the screen.
    await expect.poll(heights).toBeLessThanOrEqual(2);
  });

  test("the picture stands still and the theme changes at once", async ({ page }) => {
    await page.goto("/");

    // The buttons in the picture come with it.
    await expect(page.locator("button.pyro")).toBeVisible();

    const canvas = page.locator("canvas.landscape");
    const picture = () => canvas.evaluate((element: HTMLCanvasElement) => element.toDataURL());
    const before = await picture();

    await page.waitForTimeout(400);
    expect(await picture()).toBe(before);

    await page.getByRole("button", { name: "Switch To Night" }).click();
    await expect(page.locator(theme)).toHaveAttribute("data-theme", "night", { timeout: 500 });
    expect(await picture()).not.toBe(before);
  });
});

test("the keyboard keeps its place while the light changes", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");

  const light = page.locator("button.light");

  // It comes with the picture, and a key press does not wait for that.
  await expect(light).toBeVisible();
  await light.press("Enter");
  await expect(page.locator(theme)).toHaveAttribute("data-theme", "night", { timeout: 9000 });
  await expect(light).toBeFocused();
});

test("a click on the fire stirs it, and Pyro says thanks", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Stir The Fire" }).click();

  await expect(page.getByRole("status").last()).toHaveText("Warm. Thank you.");
});

test("the bubble over Pyro covers no word of the greeting", async ({ page }) => {
  test.slow();

  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");

    for (let press = 0; press < 6; press += 1) {
      await page.locator("button.pyro").dispatchEvent("click");
      await expect(page.locator(".bubble")).toHaveClass(/\bon\b/);
      await page.waitForTimeout(300);

      const isOver = await page.evaluate(() => {
        const bubble = document.querySelector(".bubble")!.getBoundingClientRect();
        const words = document.createRange();

        return [...document.querySelectorAll(".strip header > *")].some((line) => {
          words.selectNodeContents(line);

          return [...words.getClientRects()].some(
            ({ left, right, top, bottom }) =>
              bubble.left < right &&
              bubble.right > left &&
              bubble.top < bottom &&
              bubble.bottom > top,
          );
        });
      });

      expect(isOver, `${width}px, press ${press + 1}`).toBe(false);
    }
  }
});
