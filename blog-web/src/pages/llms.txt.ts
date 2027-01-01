import type { APIRoute } from "astro";

import { allPosts } from "../data/library";
import { addressOf, outposts } from "../data/posts";
import { site } from "../data/site";

const list = (lines: string[]) => lines.join("\n");

/** Every post in plain words, for assistants that answer questions about them. */
export const GET: APIRoute = async ({ site: home }) => {
  const posts = await allPosts();

  const parts = [
    `# ${site.title} ${site.name}`,
    `> ${site.description}`,
    `- [Website](${site.home}): Who Airscript is, with a story and a game.`,

    "## Posts",
    list(
      posts.map((post) => {
        return `- [${post.data.title}](${new URL(addressOf(post), home).href}): ${post.data.summary}`;
      }),
    ),

    "## Posts On Other Platforms",
    list(outposts.map(({ title, url, platform }) => `- [${title}](${url}): on ${platform}`)),
  ];

  return new Response(`${parts.join("\n\n")}\n`);
};
