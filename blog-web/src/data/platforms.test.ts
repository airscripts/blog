import { expect, test } from "vitest";

import { PLATFORMS, readPosts } from "./platforms";

const devTo = PLATFORMS.find(({ name }) => name === "dev.to")!;

const article = {
  title: " A Title ",
  url: "https://dev.to/airscript/a-title-1",
  published_at: "2026-12-30T18:04:11Z",
};

const read = (...articles: object[]) => readPosts(devTo, JSON.stringify(articles));

test("a post keeps its title, its address, and its day", () => {
  expect(read(article)).toEqual([
    { platform: "dev.to", title: "A Title", url: article.url, date: "2026-12-30" },
  ]);
});

test("what is no post of Airscript is left out", () => {
  const strange = [
    { ...article, title: "" },
    { ...article, title: null },
    { ...article, url: "javascript:alert(1)" },
    { ...article, url: "https://dev.to/somebody/else" },
    { ...article, published_at: "soon" },
  ];

  expect(read(article, ...strange)).toHaveLength(1);
});

test("an answer without posts never replaces the known ones", () => {
  expect(() => read()).toThrow("no posts");
  expect(() => readPosts(devTo, '{"error":"busy"}')).toThrow("not a list");
  expect(() => readPosts(devTo, "<html>")).toThrow();
});
