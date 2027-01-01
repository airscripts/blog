import type { APIRoute, InferGetStaticPropsType } from "astro";

import { answer, write } from "../../../data/feeds";
import { allPosts } from "../../../data/library";
import { topicAddress, topicName, topicPaths } from "../../../data/topics";

export const getStaticPaths = async () => topicPaths(await allPosts());

type Props = InferGetStaticPropsType<typeof getStaticPaths>;

export const GET: APIRoute<Props> = ({ props: { topic, posts }, site }) =>
  answer(write({ name: topicName(topic), path: `${topicAddress(topic)}index.xml` }, posts, site!));
