import { expect, test } from "@playwright/test";

test("the bar turns to glass once the page moves below it", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 500 });
  await page.goto("/");

  const bar = page.locator(".bar");
  const glass = () => bar.evaluate((element) => getComputedStyle(element).backdropFilter);

  expect(await glass()).toBe("none");

  await page.evaluate(() => scrollTo(0, 200));
  await expect.poll(glass).toContain("blur");

  await page.evaluate(() => scrollTo(0, 0));
  await expect.poll(glass).toBe("none");
});
