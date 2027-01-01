import { expect, type Page, test } from "@playwright/test";

const button = (page: Page) => page.getByRole("button", { name: "Install The Blog" });

/** Does what a browser does when it can install the site, and counts how often its dialog opens. */
const offer = (page: Page) =>
  page.evaluate(() => {
    const counter = window as unknown as { asked?: number };

    counter.asked ??= 0;

    const event = Object.assign(new Event("beforeinstallprompt"), {
      prompt: async () => {
        counter.asked! += 1;

        return { outcome: "dismissed" };
      },
    });

    dispatchEvent(event);
  });

const asked = (page: Page) => page.evaluate(() => (window as unknown as { asked: number }).asked);

test("the button to install shows only where the browser offers it", async ({ page }) => {
  await page.goto("/");
  await expect(button(page)).toBeHidden();

  await offer(page);
  await expect(button(page)).toBeVisible();

  await button(page).press("Enter");
  await expect(button(page)).toBeHidden();
  await expect(page.locator(".footer a >> nth=0")).toBeFocused();
  expect(await asked(page)).toBe(1);

  // Whoever said no may change their mind once the browser offers it again.
  await offer(page);
  await button(page).click();
  expect(await asked(page)).toBe(2);
});

test("the button goes once the site is installed from the menu of the browser", async ({
  page,
}) => {
  await page.goto("/");
  await offer(page);
  await expect(button(page)).toBeVisible();

  await page.evaluate(() => dispatchEvent(new Event("appinstalled")));
  await expect(button(page)).toBeHidden();
});

test("an offer that comes while the dialog is open is kept", async ({ page }) => {
  await page.goto("/");

  await page.evaluate(() => {
    const next = Object.assign(new Event("beforeinstallprompt"), { prompt: async () => {} });

    const first = Object.assign(new Event("beforeinstallprompt"), {
      prompt: async () => {
        dispatchEvent(next);
        throw new Error("The dialog was closed");
      },
    });

    dispatchEvent(first);
  });

  const errors: string[] = [];

  page.on("pageerror", ({ message }) => errors.push(message));
  await button(page).click();
  await expect(button(page)).toBeVisible();

  await button(page).click();
  await expect(button(page)).toBeHidden();
  expect(errors).toEqual([]);
});
