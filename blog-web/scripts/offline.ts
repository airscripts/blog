import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { AstroIntegration } from "astro";

import { IS_OFFLINE } from "../offline/switch.ts";

/** What the pages need beside what they name themselves. */
const FILES = [
  "theme.js",
  "images/favicon.svg",
  "images/favicon-96x96.png",
  "images/site.webmanifest",
];

const FOLDERS = ["_astro/", "cursors/"];

const read = (name: string) =>
  readFileSync(new URL(`../offline/${name}.js`, import.meta.url), "utf8");

/** The pictures that the PAGES in DIST show. The originals are too large to be saved for everybody. */
function picturesOf(dist: string, pages: string[]): string[] {
  const shown = pages.flatMap((page) => {
    const html = readFileSync(`${dist}/${page}index.html`, "utf8");

    return [...html.matchAll(/<img\b[^>]* src="\/([^"]+)"/g)].map(([, path]) => path!);
  });

  return [...new Set(shown)].sort();
}

/** The addresses of everything in DIST that works without a connection. */
function filesOf(dist: string): string[] {
  const all = readdirSync(dist, { recursive: true, encoding: "utf8" }).sort();
  const inFolders = all.filter((path) => {
    return /\.\w+$/.test(path) && FOLDERS.some((folder) => path.startsWith(folder));
  });

  const pages = all
    .filter((path) => path.endsWith("index.html"))
    .map((path) => path.slice(0, -"index.html".length));

  return [...pages, ...FILES, ...picturesOf(dist, pages), ...inFolders].map((path) => `/${path}`);
}

/** The worker for what was built in DIST. Its version changes with any of the files. */
function workerFor(dist: string): string {
  const worker = read("worker");
  const files = filesOf(dist);
  const hash = createHash("sha256").update(worker);

  for (const path of files) {
    hash
      .update(path)
      .update(readFileSync(`${dist}${path}${path.endsWith("/") ? "index.html" : ""}`));
  }

  const version = hash.digest("hex").slice(0, 12);

  return `const VERSION = ${JSON.stringify(version)};\nconst FILES = ${JSON.stringify(files)};\n\n${worker}`;
}

/** Writes the worker that lets the blog work without a connection, once everything else is built. */
export const offline = (): AstroIntegration => ({
  name: "offline",
  hooks: {
    "astro:build:done": ({ dir }) => {
      const dist = fileURLToPath(dir).replace(/\/$/, "");

      writeFileSync(`${dist}/sw.js`, IS_OFFLINE ? workerFor(dist) : read("retire"));

      // Version 1 sent messages through another company. Browsers that still have its worker get this one.
      mkdirSync(`${dist}/js/notifications`, { recursive: true });
      writeFileSync(`${dist}/js/notifications/worker.js`, read("forget"));
    },
  },
});
