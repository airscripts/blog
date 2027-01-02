import type { Post } from "./posts";

/** Topics whose name is no plain word. */
const WRITTEN: Record<string, string> = { ai: "AI", foss: "FOSS" };

/** One spelling for each topic, because its address and its feed come from it. */
export const TOPIC = /^[a-z0-9]+( [a-z0-9]+)*$/;

export const slugOf = (topic: string) => topic.toLowerCase().replaceAll(" ", "-");

export const topicName = (topic: string) =>
  WRITTEN[topic] ?? topic.replace(/\b\w/g, (letter) => letter.toUpperCase());

export const topicAddress = (topic: string) => `/topics/${slugOf(topic)}/`;

/** One route for each topic of POSTS, with the posts that belong to it. */
export const topicPaths = (posts: readonly Post[]) =>
  [...new Set(posts.map(({ data }) => data.topic))].map((topic) => ({
    params: { topic: slugOf(topic) },
    props: { topic, posts: posts.filter(({ data }) => data.topic === topic) },
  }));
