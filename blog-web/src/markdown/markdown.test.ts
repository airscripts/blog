import { markdownToHtml } from "satteri";
import { expect, test } from "vitest";

import { links } from "./links";
import { pictures } from "./pictures";

const write = async (text: string) =>
  (await markdownToHtml(text, { hastPlugins: [links, pictures] })).html;

test("a link that leaves opens in a new tab, and one inside does not", async () => {
  expect(await write("[a](https://example.com/)")).toContain(
    '<a href="https://example.com/" target="_blank" rel="noopener" aria-describedby="away">a</a>',
  );

  expect(await write("[a](/archives/)")).toContain('<a href="/archives/">a</a>');
});

test("a picture shows its painting, and leads to the original", async () => {
  const html = await write("![A knight](/images/posts/gael.png)");

  expect(html).toContain('<a class="picture" href="/images/posts/gael.png">');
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
