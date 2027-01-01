import type { APIRoute } from "astro";

import { answer, type Feed, FEEDS, write } from "../../data/feeds";
import { allPosts } from "../../data/library";

export const getStaticPaths = () =>
  FEEDS.filter(({ kind }) => kind).map((feed) => ({
    params: { name: feed.path.slice("/feeds/".length, -".xml".length) },
    props: { feed },
  }));

export const GET: APIRoute<{ feed: Feed }> = async ({ props: { feed }, site }) => {
  const posts = (await allPosts()).filter(({ data }) => data.kind === feed.kind);

  return answer(write(feed, posts, site!));
};
