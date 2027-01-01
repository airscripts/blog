/**
 * Saves what Airscript wrote on other platforms in src/data/elsewhere.json, for the next build. For a
 * platform that does not answer it takes the posts that are online, and without those the saved ones, so
 * the blog never waits for another site and never loses a post.
 */
import { readFileSync, writeFileSync } from "node:fs";

import { type Entry, PLATFORMS, readPosts } from "../src/data/platforms.ts";

const FILE = new URL("../src/data/elsewhere.json", import.meta.url);
const ONLINE = "https://blog.airscript.it/elsewhere.json";

async function get(url: string): Promise<string> {
  const response = await fetch(url, { signal: AbortSignal.timeout(20_000) });

  if (!response.ok) throw new Error(`it answered ${response.status}`);

  return response.text();
}

async function getOnline(): Promise<Entry[]> {
  try {
    return JSON.parse(await get(ONLINE)) as Entry[];
  } catch {
    return [];
  }
}

const saved = JSON.parse(readFileSync(FILE, "utf8")) as Entry[];

const lists = PLATFORMS.map(async (platform) => {
  try {
    return readPosts(platform, await get(platform.list));
  } catch (error) {
    console.warn(`Kept the known posts of ${platform.name}: ${(error as Error).message}.`);

    const isOwn = (entry: Entry) => entry.platform === platform.name;
    const online = (await getOnline()).filter(isOwn);

    return online.length > 0 ? online : saved.filter(isOwn);
  }
});

const posts = (await Promise.all(lists)).flat().toSorted((one, other) => {
  return other.date.localeCompare(one.date);
});

writeFileSync(FILE, `${JSON.stringify(posts, null, 2)}\n`);
console.log(`Saved ${posts.length} posts.`);
