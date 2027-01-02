import type { APIRoute, InferGetStaticPropsType } from "astro";

import { coverPaths, paintCover } from "../../../../data/covers";
import { answerPicture } from "../../../../pictures/answer";
import { frame } from "../../../../pictures/frame";

/** A third of the size that other sites ask for, so its pixels stay as large as on the blog. */
const SIZE = { width: 400, height: 210 };

export const getStaticPaths = coverPaths;

type Props = InferGetStaticPropsType<typeof getStaticPaths>;

/** What other sites show beside a link to a post. */
export const GET: APIRoute<Props> = async ({ props }) =>
  answerPicture(await frame(await paintCover(props.cover, SIZE), 3));
