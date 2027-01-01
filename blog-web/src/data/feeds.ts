import { KIND_NAMES, KINDS, type Kind } from "./kinds";
import { addressOf, type Post } from "./posts";
import { site } from "./site";
import { slugOf } from "./topics";

export interface Feed {
  name: string;
  path: string;
  /** Holds only this kind, or everything. */
  kind?: Kind;
}

/** The first one stands where it always stood, so nobody who reads the blog loses it. */
export const FEEDS: readonly Feed[] = [
  { name: "Everything", path: "/index.xml" },
  ...KINDS.map((kind) => ({
    name: KIND_NAMES[kind].many,
    path: `/feeds/${slugOf(KIND_NAMES[kind].many)}.xml`,
    kind,
  })),
];

const safe = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

/** The feed of everything names only the blog, and any other one what it holds, too. */
export const titleOf = ({ name, path }: Feed) =>
  `${site.title} ${site.name}${path === FEEDS[0]!.path ? "" : `: ${name}`}`;

/** FEED as RSS, with its POSTS. HOME is the address of the blog. */
export function write(feed: Feed, posts: readonly Post[], home: URL) {
  const items = posts.map((post) => {
    const address = new URL(addressOf(post), home).href;
    const { title, summary, date, tags } = post.data;

    return [
      "<item>",
      `<title>${safe(title)}</title>`,
      `<link>${address}</link>`,
      `<guid>${address}</guid>`,
      `<pubDate>${date.toUTCString()}</pubDate>`,
      ...tags.map((tag) => `<category>${safe(tag)}</category>`),
      `<description>${safe(summary)}</description>`,
      "</item>",
    ].join("");
  });

  return [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>',
    `<title>${safe(titleOf(feed))}</title>`,
    `<link>${home.href}</link>`,
    `<atom:link href="${new URL(feed.path, home).href}" rel="self" type="application/rss+xml"/>`,
    `<description>${safe(site.description)}</description>`,
    "<language>en</language>",
    ...items,
    "</channel></rss>",
    "",
  ].join("\n");
}

export const answer = (text: string) =>
  new Response(text, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
