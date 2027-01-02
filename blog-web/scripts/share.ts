/**
 * Takes the pictures that other sites show beside a link, and the cover of the repository, from the real
 * pages. Run it with `pnpm share` while `pnpm preview` runs, after a change of the logo, a title, or the
 * landscape. The picture of a post comes from its cover, when the blog is built.
 */
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const SIZE = { width: 1200, height: 630 };

/** GitHub asks for another size. */
const COVER = { width: 1280, height: 640 };

const share = (name: string) => `../public/images/share/${name}.png`;

const PICTURES = [
  {
    file: share("home"),
    path: "/",
    title: "Blog",
    text: "Notes from the field.",
    size: SIZE,
  },
  {
    file: share("archives"),
    path: "/",
    title: "Archive",
    text: "Everything I wrote.",
    size: SIZE,
  },
  {
    file: share("subscribe"),
    path: "/",
    title: "Subscribe",
    text: "No email, no account.",
    size: SIZE,
  },
  {
    file: "../../blog-assets/brand/png/blog-cover.png",
    path: "/",
    title: "Blog",
    text: "Notes from the field.",
    size: COVER,
  },
];

/** Everything but the picture of a page goes, and what is left fills the frame. */
const STYLE = `
  .bar, .footer, .words, .bubble, .skip, .hero > button { display: none !important; }
  .strip { position: fixed; z-index: 9; inset: 0; height: auto; }

  .shared { position: fixed; z-index: 99; inset: 56px auto auto 64px; }
  .shared b, .shared span { display: block; font-family: var(--font-pixel); font-weight: 400; }
  .shared b { font-size: 168px; line-height: 0.8; }
  .shared span { margin-top: 28px; font-size: 48px; line-height: 1; }
  .shared-logo { position: fixed; z-index: 99; left: 0; bottom: 0; width: 132px; }
`;

const base = process.argv[2] ?? "http://127.0.0.1:4321";
const drawing = await readFile(
  new URL("../../blog-assets/brand/svg/blog-app-icon.svg", import.meta.url),
  "base64",
);
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });

for (const { file, path, title, text, size } of PICTURES) {
  const page = await browser.newPage({
    // The page refuses styles that are not its own.
    bypassCSP: true,
    viewport: size,
    colorScheme: "light",
    reducedMotion: "reduce",
  });

  await page.goto(new URL(path, base).href);
  await page.addStyleTag({ content: STYLE });

  await page.evaluate(
    ({ title, text, drawing }) => {
      const words = document.createElement("div");
      const logo = new Image();

      words.className = "shared";
      words.innerHTML = "<b></b><span></span>";
      words.querySelector("b")!.textContent = title;
      words.querySelector("span")!.textContent = text;
      logo.className = "shared-logo";
      logo.src = `data:image/svg+xml;base64,${drawing}`;
      document.body.append(words, logo);
      dispatchEvent(new Event("resize"));

      return logo.decode();
    },
    { title, text, drawing },
  );

  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);

  await page.screenshot({ path: fileURLToPath(new URL(file, import.meta.url)) });

  await page.close();
}

await browser.close();
