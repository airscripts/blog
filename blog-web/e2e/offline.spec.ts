import { expect, type Page, test } from "@playwright/test";

import { IS_OFFLINE } from "../offline/switch";

test.skip(!IS_OFFLINE, "The pages are switched to work with a connection only.");
test.use({ serviceWorkers: "allow" });

/** Opens the site once with a connection, and waits until it is saved. */
async function visit(page: Page) {
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  // From the next page on, the worker answers.
  await page.reload();
}

test("every page opens without a connection", async ({ page, context }) => {
  await visit(page);
  await context.setOffline(true);

  for (const path of [
    "/",
    "/archives/",
    "/subscribe/",
    "/topics/life/",
    "/posts/life/why-i-grew-my-hair-after-10-years/",
  ]) {
    const errors: string[] = [];

    page.on("pageerror", ({ message }) => errors.push(message));
    await page.goto(path);

    await expect(page.locator("h1").first(), path).toBeAttached();
    await expect(page, path).not.toHaveTitle(/Offline/);
    expect(errors, path).toEqual([]);
  }
});

test("a page that was not saved says that it needs a connection", async ({ page, context }) => {
  await visit(page);
  await context.setOffline(true);
  await page.goto("/nowhere/");

  await expect(page.getByRole("heading", { level: 1 })).toContainText("No Signal.");
});

test("a page with a connection is always the newest one", async ({ page, context }) => {
  await visit(page);

  await context.route("**/archives/", (route) =>
    route.fulfill({ contentType: "text/html", body: "<title>Newer</title>" }),
  );

  await page.goto("/archives/");

  await expect(page).toHaveTitle("Newer");
});

test("a connection that hangs does not hold back a saved page", async ({ page, context }) => {
  await visit(page);
  await context.route("**/archives/", () => {});
  await page.goto("/archives/");

  await expect(page).toHaveTitle(/Archive/);
});

test("a saved post shows its painting without a connection", async ({ page, context }) => {
  await visit(page);
  await context.setOffline(true);
  await page.goto("/posts/life/if-gael-had-turned-back/");

  const width = () =>
    page.locator(".cover img").evaluate((picture: HTMLImageElement) => picture.naturalWidth);

  await expect.poll(width).toBe(336);
});

test("the worker of the old messages goes", async ({ page }) => {
  await page.goto("/");

  await page.evaluate(async () => {
    await navigator.serviceWorker.register("/js/notifications/worker.js");
  });

  await page.reload();

  const scopes = () =>
    page.evaluate(async () => {
      const workers = await navigator.serviceWorker.getRegistrations();

      return workers.map(({ scope }) => new URL(scope).pathname);
    });

  await expect.poll(scopes).not.toContain("/js/notifications/");
});
