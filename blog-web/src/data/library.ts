import { getCollection } from "astro:content";

/** Every post of the blog, the newest first. */
export const allPosts = async () =>
  (await getCollection("posts")).sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
