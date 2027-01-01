import type { APIRoute, InferGetStaticPropsType } from "astro";

import { coverPaths, paintCover } from "../../../data/covers";
import { answerPicture } from "../../../pictures/answer";
import { COVER } from "../../../pictures/sizes";

export const getStaticPaths = coverPaths;

type Props = InferGetStaticPropsType<typeof getStaticPaths>;

/** The cover at the top of a post. */
export const GET: APIRoute<Props> = async ({ props }) =>
  answerPicture(await paintCover(props.cover, COVER));
