import { describe, expect, test } from "vitest";

import { addressPart, draftOf } from "./draft";

const draft = {
  kind: "note",
  title: "It's A Test",
  topic: "Green Bytes",
  day: "2027-01-31",
} as const;

test.each([
  ["Why I Grew My Hair After 10 Years", "why-i-grew-my-hair-after-10-years"],
  ["Less Feetpics, Less Footprint", "less-feetpics-less-footprint"],
  ["It's \u00c8 Già: C++ & Rust!", "its-e-gia-c-rust"],
])("the title %s becomes the address %s", (title, part) => {
  expect(addressPart(title)).toBe(part);
});

describe("a new post", () => {
  test("stands in the folder of its topic", () => {
    expect(draftOf(draft).path).toBe("src/content/posts/green-bytes/its-a-test.md");
  });

  test("keeps a title with quotes in one piece", () => {
    expect(draftOf({ ...draft, title: 'Say "Hi"' }).text).toContain('title: "Say \\"Hi\\""');
  });

  test("asks for an address only when it is about one", () => {
    expect(draftOf(draft).text).not.toContain("link:");
    expect(draftOf({ ...draft, kind: "link" }).text).toContain('link: ""');
  });

  test("never says by itself who wrote it", () => {
    expect(draftOf(draft).text).not.toMatch(/^origin/m);
  });

  test("needs a title that can be an address", () => {
    expect(() => draftOf({ ...draft, title: "..." })).toThrow("letter or a number");
  });
});
