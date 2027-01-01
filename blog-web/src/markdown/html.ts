import { defineMdastPlugin } from "satteri";

/** A text is Markdown only, so what a post looks like and may do stays with the blog. */
export const html = defineMdastPlugin({
  name: "html",

  html(node) {
    // A note of the author to themselves shows nothing.
    if (/^<!--[^]*-->$/.test(node.value.trim())) return;

    throw new Error(
      `Write Markdown instead of ${node.value.slice(0, 60)}, or put it in backticks.`,
    );
  },
});
