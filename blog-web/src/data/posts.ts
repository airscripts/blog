import type { CollectionEntry } from "astro:content";

import elsewhere from "./elsewhere.json";

export type Post = CollectionEntry<"posts">;

/** Something of the owner on another platform. The blog points to it and copies nothing. */
export interface Outpost {
  platform: string;
  title: string;
  url: string;
  date: Date;
}

const WORDS_PER_MINUTE = 220;

export const outposts: Outpost[] = elsewhere.map((entry) => ({
  ...entry,
  date: new Date(entry.date),
}));

export const addressOf = (post: Post) => `/posts/${post.id}/`;

/** The words a person reads: no code, no addresses, and no marks of Markdown. */
export const wordsOf = (post: Post) =>
  (post.body ?? "")
    .replace(/^```.*?^```/gms, "")
    .replace(/^\[[^\]]+\]: .*$|!\[[^\]]*\]\([^)]*\)/gm, "")
    .replace(/\]\([^)]*\)|\]\[[^\]]*\]/g, "]")
    .split(/\s+/)
    .filter((word) => /[\p{L}\p{N}]/u.test(word)).length;

export const minutesOf = (post: Post) => Math.max(1, Math.round(wordsOf(post) / WORDS_PER_MINUTE));

export const dayOf = (date: Date) =>
  `${date.getUTCDate()} ${date.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" })} ${date.getUTCFullYear()}`;
