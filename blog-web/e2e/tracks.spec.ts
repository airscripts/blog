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
