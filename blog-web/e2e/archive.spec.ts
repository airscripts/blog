import { expect, type Page, test } from "@playwright/test";

const shown = (page: Page) => page.locator("[data-words]:not([hidden])");

test("words and a kind together decide what the archive shows", async ({ page }) => {
  await page.goto("/archives/");

  const all = await shown(page).count();
  const field = page.getByRole("searchbox", { name: "Find A Post" });

  await field.fill("DARK souls");
  await expect(shown(page)).toHaveCount(1);
  await expect(page.locator("#found")).toHaveText("1 post");

  await page.getByRole("radio", { name: "Elsewhere" }).check();
  await expect(shown(page)).toHaveCount(0);
  await expect(page.getByText("Nothing found.")).toBeVisible();
  await expect(page.locator("[data-year]:not([hidden])")).toHaveCount(0);

  await field.fill("");
  await page.getByRole("radio", { name: "All" }).check();
  await expect(shown(page)).toHaveCount(all);
});

test("the address of an old tag opens the archive with its posts", async ({ page }) => {
  await page.goto("/archives/#find=dark-souls");

  await expect(page.getByRole("searchbox")).toHaveValue("dark souls");
  await expect(shown(page)).toHaveCount(1);
  await expect(shown(page)).toContainText("If Gael Had Turned Back");
});

test("a strange address shows words and runs nothing", async ({ page }) => {
  const problems: string[] = [];

  page.on("pageerror", ({ message }) => problems.push(message));
  await page.goto("/archives/#find=%E0%A4%A&find=<img src=x onerror=alert(1)>");

  await expect(page.getByRole("searchbox")).toBeVisible();
  expect(problems).toEqual([]);
});

test("the topic of a post leads to everything about it", async ({ page }) => {
  await page.goto("/posts/life/if-gael-had-turned-back/");
  await page.getByRole("link", { name: "Life", exact: true }).click();

  await expect(page).toHaveURL(/\/topics\/life\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Life");
  await expect(page.getByRole("link", { name: "If Gael Had Turned Back" })).toBeVisible();
});
