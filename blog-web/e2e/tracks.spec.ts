import { expect, test } from "@playwright/test";

test.use({ colorScheme: "light" });

test("Pyro walks along the shore, and its button goes with it", async ({ page }) => {
  await page.goto("/");

  const pyro = page.locator("button.pyro");

  await expect(pyro).toBeVisible();

  const placeOf = async () => (await pyro.boundingBox())!.x;
  const before = await placeOf();

  await expect
    .poll(async () => Math.abs((await placeOf()) - before), { timeout: 12000 })
    .toBeGreaterThan(20);
});

test("nothing is painted while the lake is out of sight", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Call The Long-Neck" })).toBeAttached();

  const paintings = () =>
    page.evaluate(async () => {
      const kept = CanvasRenderingContext2D.prototype.drawImage;
      let count = 0;

      CanvasRenderingContext2D.prototype.drawImage = function (...drawn: unknown[]) {
        count += 1;
        Reflect.apply(kept, this, drawn);
      };

      await new Promise((done) => setTimeout(done, 500));
      CanvasRenderingContext2D.prototype.drawImage = kept;

      return count;
    });

  await expect.poll(paintings).toBeGreaterThan(0);
  await page.locator("footer").scrollIntoViewIfNeeded();
  await expect.poll(paintings).toBe(0);
});

test("the moon stands clear of the words on a phone", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });

  for (const width of [320, 360, 390]) {
    await page.setViewportSize({ width, height: 740 });
    await page.goto("/");

    const words = page.locator(".hero header");
    const moon = page.locator("button.light");

    // The button is a fifth wider than the disc on each side.
    await expect
      .poll(async () => {
        const [text, light] = await Promise.all([words.boundingBox(), moon.boundingBox()]);

        return light!.y + light!.height * 0.09 - (text!.y + text!.height);
      })
      .toBeGreaterThan(-2);
  }
});
