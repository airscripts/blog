// Runs in the browser beside the pages, and answers for them when there is no connection. The build
// puts two values before it: VERSION, and FILES, the addresses that work without a connection.
/* global VERSION, FILES */

const PREFIX = "airscript-";
const CACHE = PREFIX + VERSION;

/** What the first version of the blog called its stores. */
const FIRST = /^(assets|content|offline|404)-v1(\.|$)/;

/** How long a page or a file may take before the saved one is shown, in milliseconds. */
const PAGE_WAIT = 3000;
const FILE_WAIT = 1000;

self.addEventListener("install", (event) => {
  event.waitUntil(save());
});

// It takes over only when no page of the last version is open, so none of them loses its files. The
// worker of the first version is the exception: it answers with saved pages before it asks for new ones.
self.addEventListener("activate", (event) => {
  event.waitUntil(clearOld());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const { origin, pathname } = new URL(request.url);

  if (request.method !== "GET" || origin !== self.location.origin) return;

  if (request.mode === "navigate") event.respondWith(answerPage(request, pathname));
  else if (isFixed(pathname)) event.respondWith(answerFixed(request, pathname));
  else if (FILES.includes(pathname)) event.respondWith(answerFile(request, pathname));
});

/** All files or none, so that pages never meet the files of another version. What is saved already
 * goes only once that has worked, because it may still be needed. */
async function save() {
  const cache = await caches.open(CACHE);

  // After a return to an earlier version, its files may be there and in use.
  if (!(await isWhole(cache))) await fill(cache);

  await dropWaiting();

  if ((await caches.keys()).some((name) => FIRST.test(name))) await self.skipWaiting();
}

async function fill(cache) {
  try {
    await cache.addAll(
      // A file with a hash in its name never changes. Anything else is asked for anew.
      FILES.map((path) => (isFixed(path) ? path : new Request(path, { cache: "no-cache" }))),
    );

    // A release that arrives meanwhile would leave pages whose files are missing.
    if (!(await isWhole(cache))) throw new Error("Another version went online");
  } catch (error) {
    await caches.delete(CACHE);
    throw error;
  }
}

/** Whether every file is there, and every page names only files of this version. */
async function isWhole(cache) {
  for (const path of FILES) {
    const file = await cache.match(path);

    if (!file) return false;
    if (!path.endsWith("/")) continue;

    const named = (await file.text()).match(/\/_astro\/[\w./-]+/g) ?? [];

    if (!named.every((name) => FILES.includes(name))) return false;
  }

  return true;
}

const isFixed = (path) => path.startsWith("/_astro/");

async function savedNames() {
  return (await caches.keys()).filter((name) => name.startsWith(PREFIX));
}

/** Versions that never took over, while a page stayed open for days. The oldest one is in use. */
async function dropWaiting() {
  const [, ...waiting] = await savedNames();

  await Promise.all(waiting.filter((name) => name !== CACHE).map((name) => caches.delete(name)));
}

/** Only what came before this version: a newer one may be on its way at this moment. */
async function clearOld() {
  const names = await savedNames();
  const first = (await caches.keys()).filter((name) => FIRST.test(name));
  const old = [...first, ...names.slice(0, Math.max(names.indexOf(CACHE), 0))];

  await Promise.all(old.map((name) => caches.delete(name)));
}

/** What is saved for PATH. A browser whose storage is broken has nothing, and still gets the site. */
async function savedAt(path) {
  try {
    const cache = await caches.open(CACHE);

    return await cache.match(path);
  } catch {
    return undefined;
  }
}

/** Pages are asked for first, so that a new version always wins. */
async function answerPage(request, pathname) {
  const path = pathname.endsWith("/") ? pathname : `${pathname}/`;
  const saved = await savedAt(path);

  try {
    return await freshOr(request, saved, PAGE_WAIT);
  } catch {
    return (await savedAt("/offline/")) ?? Response.error();
  }
}

async function answerFile(request, pathname) {
  return freshOr(request, await savedAt(pathname), FILE_WAIT);
}

async function answerFixed(request, pathname) {
  return (await savedAt(pathname)) ?? fetch(request);
}

/** The answer of the network, or SAVED when that fails or takes longer than WAIT. */
async function freshOr(request, saved, wait) {
  const fresh = fetch(request);

  if (!saved) return fresh;

  const late = new Promise((done) => setTimeout(done, wait));

  try {
    const answer = await Promise.race([fresh, late]);

    return answer && answer.status < 500 ? answer : saved;
  } catch {
    return saved;
  } finally {
    // Nobody waits for it any more, so its failure is no error.
    fresh.catch(() => {});
  }
}
