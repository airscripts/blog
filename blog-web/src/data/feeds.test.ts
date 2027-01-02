import { expect, test } from "vitest";

import { FEEDS, titleOf, write } from "./feeds";
import type { Post } from "./posts";

const HOME = new URL("https://blog.airscript.it");

const post = (data: object) =>
  ({
    id: "life/a-post",
    data: { title: "A", summary: "B", date: new Date("2027-01-31"), tags: [], ...data },
  }) as unknown as Post;

test("the feed of everything stands where it always stood", () => {
  expect(FEEDS[0]).toMatchObject({ path: "/index.xml" });
  expect(titleOf(FEEDS[0]!)).toBe("Airscript Blog");
});

test("every feed has an address of its own", () => {
  expect(new Set(FEEDS.map(({ path }) => path)).size).toBe(FEEDS.length);
  expect(FEEDS.map(({ path }) => path)).toContain("/feeds/today-i-learned.xml");
});

test("a post is known by its address, so that no reader shows it twice", () => {
  const feed = write(FEEDS[0]!, [post({})], HOME);

  expect(feed).toContain("<guid>https://blog.airscript.it/posts/life/a-post/</guid>");
  expect(feed).toContain("<pubDate>Sun, 31 Jan 2027 00:00:00 GMT</pubDate>");
});

test("no text of a post can end its place in the feed", () => {
  const feed = write(FEEDS[0]!, [post({ title: "a </title> & b", tags: ["<c>"] })], HOME);

  expect(feed).toContain("<title>a &lt;/title&gt; &amp; b</title>");
  expect(feed).toContain("<category>&lt;c&gt;</category>");
});
