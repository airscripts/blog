import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { beforeEach, describe, expect, it, vi } from "vitest";

const HOST = "https://blog.airscript.it";

type Handler = (event: object) => void;

/** As much of a browser as a worker needs. */
class Browser {
  readonly stores = new Map<string, Map<string, Response>>();
  readonly unregister = vi.fn(async () => true);
  readonly skipWaiting = vi.fn();
  readonly pages: Record<string, string> = {};
  isBroken = false;

  /** Starts the file NAME, and returns how to send it an event and wait for its answer. */
  start(name: string, values: Record<string, unknown> = {}) {
    const handlers = new Map<string, Handler>();

    runInNewContext(readFileSync(new URL(`./${name}.js`, import.meta.url), "utf8"), {
      ...values,
      URL,
      Response,
      setTimeout,
      Request: class {
        constructor(readonly url: string) {}
      },
      fetch: (request: { url: string }) => this.fetch(request.url),
      caches: {
        open: async (key: string) => this.open(key),
        keys: async () => [...this.stores.keys()],
        delete: async (key: string) => this.stores.delete(key),
      },
      self: {
        location: { origin: HOST },
        registration: { unregister: this.unregister },
        skipWaiting: this.skipWaiting,
        addEventListener: (type: string, handler: Handler) => handlers.set(type, handler),
      },
    });

    return (type: string, event: object = {}) =>
      new Promise<Response | undefined>((done, failed) => {
        const wait = (work: Promise<Response | undefined>) => void work.then(done, failed);

        handlers.get(type)!({ ...event, waitUntil: wait, respondWith: wait });
      });
  }

  private async fetch(url: string) {
    const text = this.pages[url.replace(HOST, "")];

    if (text === undefined) throw new TypeError("No connection");

    return new Response(text);
  }

  private open(key: string) {
    if (this.isBroken) throw new Error("The storage is broken");

    const store = this.stores.get(key) ?? new Map<string, Response>();

    this.stores.set(key, store);

    return {
      match: async (path: string) => store.get(path)?.clone(),
      addAll: async (requests: (string | { url: string })[]) => {
        for (const request of requests) {
          const path = typeof request === "string" ? request : request.url;

          store.set(path, await this.fetch(path));
        }
      },
    };
  }
}

const visit = (path: string) => ({
  request: { method: "GET", mode: "navigate", url: `${HOST}${path}` },
});

/** Puts VERSION online, in place of the one before. */
function publish(version: string) {
  browser.pages["/"] = `<script src="/_astro/${version}.js">`;
  browser.pages[`/_astro/${version}.js`] = version;
}

const release = (version: string) => ({ VERSION: version, FILES: ["/", `/_astro/${version}.js`] });

let browser: Browser;

beforeEach(() => {
  browser = new Browser();
  publish("a");
});

it("shows what it saved when there is no connection", async () => {
  const send = browser.start("worker", release("a"));

  await send("install");
  delete browser.pages["/"];

  expect(await (await send("fetch", visit("/")))?.text()).toContain("/_astro/a.js");
});

it("saves nothing when another version goes online meanwhile", async () => {
  browser.pages["/"] = '<script src="/_astro/b.js">';

  await expect(browser.start("worker", release("a"))("install")).rejects.toThrow("Another version");
  expect([...browser.stores.keys()]).toEqual([]);
});

it("leaves the site online when the storage of the browser is broken", async () => {
  const send = browser.start("worker", release("a"));

  browser.isBroken = true;

  expect((await send("fetch", visit("/")))?.status).toBe(200);
});

it("keeps the version in use and the newest one, while a page stays open", async () => {
  for (const version of ["a", "b", "c", "d"]) {
    publish(version);
    await browser.start("worker", release(version))("install");
  }

  expect([...browser.stores.keys()]).toEqual(["airscript-a", "airscript-d"]);
});

it("keeps what waits when a newer version cannot be saved", async () => {
  for (const version of ["a", "b"]) {
    publish(version);
    await browser.start("worker", release(version))("install");
  }

  await expect(browser.start("worker", release("c"))("install")).rejects.toThrow();
  expect([...browser.stores.keys()]).toEqual(["airscript-a", "airscript-b"]);
});

it("keeps the version in use when the site returns to it without a connection", async () => {
  await browser.start("worker", release("a"))("install");
  delete browser.pages["/"];
  await browser.start("worker", release("a"))("install");

  expect(browser.stores.get("airscript-a")?.size).toBe(2);
});

it("clears older versions, and leaves a newer one that is on its way", async () => {
  for (const key of ["airscript-a", "airscript-b", "airscript-c"])
    browser.stores.set(key, new Map());

  await browser.start("worker", release("b"))("activate");

  expect([...browser.stores.keys()]).toEqual(["airscript-b", "airscript-c"]);
});

it("forgets everything of the site, and nothing else, once it is switched off", async () => {
  browser.stores.set("airscript-a", new Map()).set("other", new Map());

  await browser.start("retire")("activate");

  expect([...browser.stores.keys()]).toEqual(["other"]);
  expect(browser.unregister).toHaveBeenCalledOnce();
});

describe("a browser that still has the worker of the first version", () => {
  const FIRST = ["assets-v1.12.0", "content-v1.12.0", "offline-v1.12.0", "404-v1.12.0"];

  beforeEach(() => {
    for (const key of FIRST) browser.stores.set(key, new Map());
  });

  it("gets the new one at once, which clears what the old one saved", async () => {
    const send = browser.start("worker", release("a"));

    await send("install");
    expect(browser.skipWaiting).toHaveBeenCalledOnce();

    await send("activate");
    expect([...browser.stores.keys()]).toEqual(["airscript-a"]);
  });

  it("is the only one whose pages lose their worker while they are open", async () => {
    browser.stores.clear();
    await browser.start("worker", release("a"))("install");

    expect(browser.skipWaiting).not.toHaveBeenCalled();
  });
});

it("removes the worker of the messages, and nothing that the blog saved", async () => {
  browser.stores.set("airscript-a", new Map());

  await browser.start("forget")("activate");

  expect(browser.unregister).toHaveBeenCalledOnce();
  expect([...browser.stores.keys()]).toEqual(["airscript-a"]);
});
