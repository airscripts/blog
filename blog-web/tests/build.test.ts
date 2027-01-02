import { existsSync, readFileSync, readdirSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { describe, expect, test } from "vitest";

import { IS_OFFLINE } from "../offline/switch";

const HOME = "https://blog.airscript.it";

const read = (path: string) => readFileSync(`dist/${path}`, "utf8");

/** What PATH makes a browser do. Code in a text is an example only, and may say anything. */
const markupOf = (path: string) => read(path).replace(/<code\b.*?<\/code>/gs, "");

const pages = readdirSync("dist", { recursive: true, encoding: "utf8" }).filter((path) => {
  return path.endsWith(".html");
});

/** The addresses that search engines may know. */
const paths = pages
  .filter((page) => page.endsWith("index.html") && !page.startsWith("offline/"))
  .map((page) => page.slice(0, -"index.html".length));

const posts = paths.filter((path) => path.startsWith("posts/"));

const redirects = new Map(
  read("_redirects")
    .split("\n")
    .filter(Boolean)
    .map((line) => line.split(" ") as [string, string, string])
    .map(([from, to]) => [from, to]),
);

test("every page has a security policy that allows no other origin", () => {
  for (const page of pages) {
    const policy = read(page).match(/content-security-policy" content="([^"]+)"/)?.[1] ?? "";

    expect(policy, page).toContain("default-src 'self'");
    expect(policy, page).not.toMatch(/unsafe-inline|https?:/);
  }
});

test("every file that a page names is there", () => {
  for (const page of pages) {
    for (const [, path] of markupOf(page).matchAll(/(?:href|src)="(\/[^"#?]*)/g)) {
      const file = path?.endsWith("/") ? `${path}index.html` : path;

      expect(existsSync(`dist${file}`), `${page} names ${path}`).toBe(true);
    }
  }
});

test("the manifest names pictures that are there, in the size it says", () => {
  const { icons, screenshots } = JSON.parse(read("images/site.webmanifest")) as Record<
    "icons" | "screenshots",
    { src: string; sizes: string; type: string }[]
  >;

  for (const { src, sizes, type } of [...icons, ...screenshots]) {
    const file = readFileSync(`dist${src}`);

    // A PNG file holds its width and height at these two places.
    if (type === "image/png") {
      expect(`${file.readUInt32BE(16)}x${file.readUInt32BE(20)}`, src).toBe(sizes);
    }
  }
});

test("the installed app is never taken for the site", () => {
  const { name, short_name: short } = JSON.parse(read("images/site.webmanifest"));

  expect([name, short]).toEqual(["Airscript Blog", "Airscript Blog"]);
});

test("the footer names the version of the site", () => {
  const { version } = JSON.parse(readFileSync("package.json", "utf8")) as { version: string };

  expect(read("index.html")).toContain(`/releases/tag/v${version}"`);
});

test("links that leave the site open in a new tab, and say so", () => {
  for (const page of pages) {
    const links = [...markupOf(page).matchAll(/<a\b[^>]*>/g)].map(([tag]) => tag);

    for (const link of links) {
      const leaves = /href="https?:/.test(link);

      expect(/target="_blank"/.test(link), `${page} has ${link}`).toBe(leaves);

      if (leaves) {
        expect(link, page).toMatch(/rel="[^"]*\bnoopener\b/);
        expect(link, page).toContain('aria-describedby="_away"');
        expect(read(page), page).toContain('id="_away"');
      }
    }
  }
});

test("every page has the motion it names, and none for those who asked for less", () => {
  for (const page of pages) {
    const html = markupOf(page);
    const known = new Set([...html.matchAll(/@keyframes ([\w-]+)/g)].map(([, name]) => name));

    const named = [...html.matchAll(/animation(?:-name)?:([^;}]+)/g)].flatMap(([, value]) =>
      [...value!.matchAll(/(?:^|[\s,])([a-z][\w-]*)(?![\w(.-])/g)].map(([, word]) => word!),
    );

    const words =
      /^(?:none|both|forwards|backwards|infinite|alternate|ease.*|linear|(?:step-)?(?:end|start)|s|ms|important)$/;
    const missing = named.filter((name) => !words.test(name) && !known.has(name));

    expect(missing, page).toEqual([]);
    expect(html, page).toMatch(/prefers-reduced-motion:\s*reduce/);
  }
});

test("only pages are fetched ahead, never a large original", () => {
  for (const post of posts) {
    for (const [link] of markupOf(`${post}index.html`).matchAll(
      /<a [^>]*href="\/images\/[^>]*>/g,
    )) {
      expect(link, post).toContain('data-astro-prefetch="false"');
    }
  }
});

test("a page stays small, so it is there at once on a slow phone", () => {
  for (const page of pages) {
    const size = gzipSync(read(page)).length;
    // A post is as long as what it says.
    const limit = page.startsWith("posts/") ? 40 : 16;

    expect(size, page).toBeLessThan(limit * 1024);
  }
});

test("a shared link shows a title, a text, and a picture of the size it promises", () => {
  for (const page of pages) {
    const html = read(page);

    const tag = (name: string) => {
      return html.match(new RegExp(`<meta property="og:${name}" content="([^"]+)"`))?.[1] ?? "";
    };

    expect(html, page).toContain('prefix="og: https://ogp.me/ns#"');

    for (const name of ["title", "type", "description", "site_name", "locale", "image:alt"]) {
      expect(tag(name), `${page} og:${name}`).not.toBe("");
    }

    expect(tag("url"), page).toMatch(/^https:\/\/blog\.airscript\.it\//);
    expect(tag("image"), page).toMatch(/^https:\/\/blog\.airscript\.it\//);

    const picture = readFileSync(`dist${new URL(tag("image")).pathname}`);

    expect(tag("image:type"), page).toBe("image/png");
    expect(picture.subarray(1, 4).toString(), page).toBe("PNG");
    expect(String(picture.readUInt32BE(16)), page).toBe(tag("image:width"));
    expect(String(picture.readUInt32BE(20)), page).toBe(tag("image:height"));
  }
});

test("search engines and assistants find every page, and who wrote it", () => {
  expect(read("robots.txt")).toContain(`Sitemap: ${HOME}/sitemap-index.xml`);

  for (const path of paths) {
    const html = read(`${path}index.html`);

    expect(read("sitemap-0.xml")).toContain(`<loc>${HOME}/${path}</loc>`);
    expect(html).toContain(`<link rel="canonical" href="${HOME}/${path}">`);
    expect(html).not.toContain('content="noindex"');
  }

  for (const path of posts) expect(read("llms.txt")).toContain(`(${HOME}/${path})`);
});

const factsOf = (path: string) => {
  const text = read(`${path}index.html`).match(
    /<script type="application\/ld\+json">(.+?)<\/script>/,
  )?.[1];

  return JSON.parse(text ?? "{}");
};

test("a post says in facts what it is, when it was written, and by whom", () => {
  const author = { "@type": "Person", alternateName: "Airscript" };

  expect(factsOf("")).toMatchObject({ "@type": "Blog", author });

  for (const path of posts) {
    expect(factsOf(path), path).toMatchObject({
      "@type": "BlogPosting",
      url: `${HOME}/${path}`,
      datePublished: expect.stringMatching(/^\d{4}-\d\d-\d\d$/),
      author,
    });
  }
});

test("every page has a title and a text of its own for shared links", () => {
  // A post may be called like its topic.
  for (const group of [posts, paths.filter((path) => !posts.includes(path))]) {
    const seen = { titles: new Set(), texts: new Set() };

    for (const path of group) {
      const html = read(`${path}index.html`);

      seen.titles.add(html.match(/<title>(Airscript(?: \||:) [^<]+)<\/title>/)?.[1]);
      seen.texts.add(html.match(/<meta name="description" content="([^"]+)"/)?.[1]);
    }

    for (const [kind, values] of Object.entries(seen)) {
      expect(values.size, kind).toBe(group.length);
      expect(values, kind).not.toContain(undefined);
    }
  }
});

describe("whoever subscribed or linked before version 2", () => {
  /** Every address that version 1 had, from its sitemap and its feeds. */
  const KNOWN = readFileSync("tests/version-1.txt", "utf8").trim().split("\n");

  /** Where ADDRESS leads, as the host decides it: the first line that fits. */
  const leadTo = (address: string) => {
    for (const [from, to] of redirects) {
      const names = [...from.matchAll(/:(\w+)/g)].map(([, name]) => name!);
      const found = new RegExp(`^${from.replaceAll(".", "\\.").replace(/:\w+/g, "([^/]+)")}$`).exec(
        address,
      );

      if (found)
        return names.reduce((path, name, at) => path.replace(`:${name}`, found[at + 1]!), to);
    }

    return undefined;
  };

  test.each(KNOWN)("%s still leads to something", (address) => {
    let at = address;

    for (let step = 0; step < 3; step += 1) at = leadTo(at) ?? at;

    if (at.startsWith("https://www.airscript.it/")) return;

    const [path] = at.split("#");

    expect(existsSync(`dist${path!.endsWith("/") ? `${path}index.html` : path}`), at).toBe(true);
  });

  test("finds the posts of each old tag", () => {
    const words = [...read("archives/index.html").matchAll(/data-words="([^"]+)"/g)].map(
      ([, text]) => text!,
    );

    for (const to of redirects.values()) {
      const wanted = to.split("#find=")[1]?.split("-");

      if (!wanted) continue;
      expect(
        words.some((text) => wanted.every((word) => text.includes(word))),
        to,
      ).toBe(true);
    }
  });
});

describe("the feeds", () => {
  const feeds = readdirSync("dist", { recursive: true, encoding: "utf8" }).filter((path) => {
    return path === "index.xml" || /^(feeds|topics)\/.+\.xml$/.test(path);
  });

  const addressesIn = (feed: string) =>
    [...read(feed).matchAll(/<guid>([^<]+)<\/guid>/g)].map(([, address]) => address!);

  test("hold every post, the newest first", () => {
    const days = [...read("index.xml").matchAll(/<pubDate>([^<]+)</g)].map(([, day]) =>
      Date.parse(day!),
    );

    expect(addressesIn("index.xml").sort()).toEqual(posts.map((path) => `${HOME}/${path}`).sort());
    expect(days).toEqual(days.toSorted((one, other) => other - one));
  });

  test("name only pages that are there, and themselves", () => {
    for (const feed of feeds) {
      expect(read(feed), feed).toContain(`<atom:link href="${HOME}/${feed}" rel="self"`);

      for (const address of addressesIn(feed)) {
        expect(existsSync(`dist${new URL(address).pathname}index.html`), address).toBe(true);
      }
    }
  });

  test("are known to every page", () => {
    for (const page of pages) expect(read(page), page).toContain('type="application/rss+xml"');
  });
});

describe.runIf(IS_OFFLINE)("what is saved in a browser", () => {
  const fileOf = (path: string) => `${path.slice(1)}${path.endsWith("/") ? "index.html" : ""}`;

  const savedFiles = () =>
    JSON.parse(read("sw.js").match(/^const FILES = (.+);$/m)![1]!) as string[];

  test("holds every page", () => {
    const built = pages.filter((page) => page !== "404.html").sort();
    const saved = savedFiles().filter((path) => path.endsWith("/"));

    expect(saved.map(fileOf).sort()).toEqual(built);
  });

  test("holds everything that these pages load", () => {
    const saved = savedFiles();

    for (const page of saved.filter((path) => path.endsWith("/"))) {
      const html = markupOf(fileOf(page));

      const loaded = [
        ...html.matchAll(/\/_astro\/[\w./-]+/g),
        ...html.matchAll(/(?<=src="|url\(["']?)\/[^"')]+/g),
      ];

      for (const [file] of loaded) expect(saved, page).toContain(file);
    }
  });

  // When this fails one day, save only the newest posts.
  test("stays small", () => {
    const sizes = savedFiles().map((path) => gzipSync(readFileSync(`dist/${fileOf(path)}`)).length);

    expect(sizes.reduce((sum, size) => sum + size, 0)).toBeLessThan(1024 * 1024);
  });
});
