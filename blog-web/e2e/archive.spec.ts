import { expect, type Page, test } from "@playwright/test";

import { LONG_POST } from "./posts";

const shown = (page: Page) => page.locator("[data-words]:not([hidden])");

/** The title of a post that is there, to look for. */
const titleOf = (page: Page) => page.locator(".entry a").first().innerText();

test("words and a kind together decide what the archive shows", async ({ page }) => {
  await page.goto("/archives/");

  const all = await shown(page).count();
  const title = await titleOf(page);
  const field = page.getByRole("searchbox", { name: "Find A Post" });

  await field.fill(title.toUpperCase());
  await expect(shown(page).first()).toContainText(title);
  expect(await shown(page).count()).toBeLessThan(all);
  await expect(page.locator("#found")).toHaveText(/^\d+ posts?$/);

  await field.fill("no post has such words");
  await expect(shown(page)).toHaveCount(0);
  await expect(page.getByText("Nothing found.")).toBeVisible();
  await expect(page.locator("[data-year]:not([hidden])")).toHaveCount(0);

  await field.fill("");
  await page.getByRole("radio", { name: "Elsewhere" }).check();
  await expect(page.locator(".entry:visible")).toHaveCount(0);

  await page.getByRole("radio", { name: "All" }).check();
  await expect(shown(page)).toHaveCount(all);
});

test("what one looked for is still there after a post was read", async ({ page }) => {
  await page.goto("/archives/");

  const title = await titleOf(page);

  const kind = await shown(page).filter({ hasText: title }).first().getAttribute("data-kind");
  const choice = page.locator(`[name=kind][value="${kind}"]`);

  await page.getByRole("searchbox").fill(title);
  await choice.check();

  const count = await shown(page).count();

  await page.getByRole("link", { name: title }).first().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  await page.goBack();

  await expect(page.getByRole("searchbox")).toHaveValue(title);
  await expect(choice).toBeChecked();
  await expect(shown(page)).toHaveCount(count);
});

test("the address of an old tag opens the archive with its posts", async ({ page }) => {
  await page.goto("/archives/#find=open-source");

  await expect(page.getByRole("searchbox")).toHaveValue("open source");
  await expect(shown(page).first()).toBeVisible();

  await page.evaluate(() => (location.hash = "find=no-such-words"));
  await expect(shown(page)).toHaveCount(0);
});

test("a strange address shows words and runs nothing", async ({ page }) => {
  const problems: string[] = [];

  page.on("pageerror", ({ message }) => problems.push(message));
  await page.goto("/archives/#find=%E0%A4%A&find=<img src=x onerror=alert(1)>");

  await expect(page.getByRole("searchbox")).toBeVisible();
  expect(problems).toEqual([]);
});

test("the topic of a post leads to everything about it", async ({ page }) => {
  await page.goto(LONG_POST);

  const title = await page.getByRole("heading", { level: 1 }).innerText();
  const topic = page.locator(".post .topic");
  const name = await topic.innerText();

  await topic.click();
  await expect(page).toHaveURL(/\/topics\/[\w-]+\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
  await expect(page.getByRole("link", { name: title })).toBeVisible();
});

test("going to the content keeps the search", async ({ page }) => {
  await page.goto("/archives/");

  const field = page.locator("[name=words]");
  const shown = page.locator("[data-words]:not([hidden])");
  const title = (await page.locator("[data-words]").first().getAttribute("data-words"))!;

  await field.fill(title);

  const count = await shown.count();

  await page.evaluate(() => {
    location.hash = "_main";
  });

  await page.waitForTimeout(100);
  await expect(field).toHaveValue(title);
  await expect(shown).toHaveCount(count);
});
