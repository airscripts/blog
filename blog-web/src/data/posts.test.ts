import { expect, test } from "vitest";

import { dayOf, minutesOf, type Post, wordsOf } from "./posts";

const post = (body: string) => ({ body }) as Post;

test.each([
  ["plain words", "one two three", 3],
  ["a number, but no lone sign", "one - 2 & *", 2],
  ["the words of a link, and not its address", "[one two](https://example.com/a) three", 3],
  ["a link with a name for its address", "[one][a] two\n\n[a]: https://example.com/b c", 2],
  ["no code", "one\n\n```js\nconst two = 3;\n```\n\ntwo", 2],
  ["no picture", "one ![what one sees](/images/posts/a.png) two", 2],
])("counts %s", (_, body, count) => {
  expect(wordsOf(post(body))).toBe(count);
});

test("nothing is read in less than a minute", () => {
  expect(minutesOf(post("one"))).toBe(1);
  expect(minutesOf(post("one ".repeat(660)))).toBe(3);
});

test("a day is the same everywhere", () => {
  expect(dayOf(new Date("2027-01-31T23:59:00Z"))).toBe("31 Jan 2027");
});
