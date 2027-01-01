import { markdownToHtml } from "satteri";
import { expect, test } from "vitest";

import { html } from "./html";
import { links } from "./links";
import { pictures } from "./pictures";
import { tables } from "./tables";

const write = async (text: string) =>
  (await markdownToHtml(text, { mdastPlugins: [html], hastPlugins: [links, pictures, tables] }))
    .html;

test("a link that leaves opens in a new tab, and one inside does not", async () => {
  expect(await write("[a](https://example.com/)")).toContain(
    '<a href="https://example.com/" target="_blank" rel="noopener" aria-describedby="_away">a</a>',
  );

  expect(await write("[a](/archives/)")).toContain('<a href="/archives/">a</a>');

  expect(await write("[a](https://blog.airscript.it/archives/)")).toContain(
    '<a href="/archives/">a</a>',
  );
});

test("a table scrolls by itself, and its columns keep their side without a style", async () => {
  const table = await write("| a | b |\n|---|--:|\n| 1 | 2 |");

  expect(table).toMatch(
    /<div class="table" role="region" aria-label="Table" tabindex="0">\s*<table>/,
  );
  expect(table).toContain('<td class="to-right">2</td>');
  expect(table).not.toContain("style=");
});

test("HTML stops the build, but not as an example or as a note of the author", async () => {
  await expect(write("a <script>b</script>")).rejects.toThrow("Write Markdown");
  await expect(write('<img src="https://example.com/a.png">')).rejects.toThrow("Write Markdown");

  expect(await write("`<b>`")).toContain("&lt;b&gt;");
  await expect(write("<!-- later -->\n\na")).resolves.toContain("a");
});

test("a picture shows its painting, and leads to the original", async () => {
  const html = await write("![A knight](/images/posts/gael.png)");

  expect(html).toContain(
    '<a class="picture" href="/images/posts/gael.png" data-astro-prefetch="false">',
  );
  expect(html).toMatch(
    /<img src="\/images\/painted\/gael\.png" alt="A knight" width="336" height="\d+"/,
  );
  expect(html).toContain("See The Original");
});

test("a picture from elsewhere, without words, or that is not there stops the build", async () => {
  await expect(write("![a](https://example.com/a.png)")).rejects.toThrow("no picture of the blog");
  await expect(write("![](/images/posts/gael.png)")).rejects.toThrow("Say what one sees");
  await expect(write("![a](/images/posts/nothing.png)")).rejects.toThrow();
});
