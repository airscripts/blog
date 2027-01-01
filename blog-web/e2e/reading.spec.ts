import { expect, test } from "@playwright/test";

const POST = "/posts/foss/building-anally-fast-stuff/";

test.describe("with a clipboard", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] });

  const copied = "navigator.clipboard.readText()";

  test("one press copies the link of a post, and says so for a moment", async ({ page }) => {
    await page.goto(POST);

    const button = page.locator("footer .shares button");

    await button.click();
    await expect(button).toHaveAccessibleName("Copied");
    expect(await page.evaluate(copied)).toBe(`https://blog.airscript.it${POST}`);
    await expect(button).toHaveAccessibleName("Copy Link", { timeout: 4000 });
  });

  test("one press copies code, and nothing but code", async ({ page }) => {
    await page.goto(POST);

    const code = page.locator(".code").first();

    await code.getByRole("button", { name: "Copy" }).click();
    await expect(code.getByRole("button")).toHaveText("Copied");
    expect(await page.evaluate(copied)).toBe(await code.locator("pre").textContent());
  });

  test("one press copies the address of a feed", async ({ page }) => {
    await page.goto("/subscribe/");
    await page.getByRole("button", { name: "Copy The Address Of Everything" }).click();

    expect(await page.evaluate(copied)).toBe("https://blog.airscript.it/index.xml");
  });
});

test("the ways to share lead to this post, and load nothing before a press", async ({ page }) => {
  const foreign: string[] = [];

  page.on("request", (request) => {
    if (new URL(request.url()).hostname !== "127.0.0.1") foreign.push(request.url());
  });

  await page.goto(POST);

  const links = page.locator("footer .shares a");

  for (const link of await links.all()) {
    const address = decodeURIComponent((await link.getAttribute("href"))!);

    expect(address).toContain(`https://blog.airscript.it${POST}`);
  }

  expect(foreign).toEqual([]);
});

test("the list of parts marks where one reads", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(POST);

  const part = page.locator(".parts a").nth(2);

  await part.click();
  await expect(part).toHaveAttribute("aria-current", "true");
  await expect(page.locator(".parts a[aria-current]")).toHaveCount(1);
});

test("the way back to the top comes once one has left it", async ({ page }) => {
  await page.goto(POST);

  const top = page.getByRole("link", { name: "Back To Top" });

  await expect(top).toBeHidden();
  await page.evaluate(() => scrollTo(0, 3000));
  await expect(top).toBeVisible();

  await top.click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await expect(top).toBeHidden();
});

test("a cover leads to the picture as it was", async ({ page }) => {
  await page.goto("/posts/life/if-gael-had-turned-back/");
  await page.locator(".cover").click();
  await expect(page).toHaveURL(/\/images\/posts\/gael\.png$/);
});

test.describe("without scripts", () => {
  test.use({ javaScriptEnabled: false });

  test("everything can be read, and nothing waits to appear", async ({ page }) => {
    for (const path of ["/", "/archives/", POST]) {
      await page.goto(path);
      await expect(page.locator(".below")).toHaveCount(0);
      await expect(page.locator("main h1")).toBeVisible();
    }

    await expect(page.getByText("On This Page")).toBeVisible();
    await page.goto("/archives/");
    await expect(page.locator("#find")).toBeHidden();
    await expect(page.locator(".entry").first()).toBeVisible();
  });
});
