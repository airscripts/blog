import type { APIRoute, InferGetStaticPropsType } from "astro";

import { coverPaths, paintCover } from "../../../data/covers";
import { answerPicture } from "../../../pictures/answer";
import { SMALL } from "../../../pictures/sizes";

export const getStaticPaths = coverPaths;

type Props = InferGetStaticPropsType<typeof getStaticPaths>;

/** The cover in a list, which may come closer so that one sees what it shows. */
export const GET: APIRoute<Props> = async ({ props: { cover } }) =>
  answerPicture(await paintCover(cover, { ...SMALL, zoom: cover.zoom }));
