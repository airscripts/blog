import type { APIRoute, InferGetStaticPropsType } from "astro";

import { picturePaths } from "../../../data/covers";
import { answerPicture } from "../../../pictures/answer";
import { readPicture } from "../../../pictures/files";
import { paint } from "../../../pictures/paint";
import { PAINTING_WIDTH } from "../../../pictures/sizes";

export const getStaticPaths = picturePaths;

type Props = InferGetStaticPropsType<typeof getStaticPaths>;

/** A picture that stands in a text. */
export const GET: APIRoute<Props> = async ({ props }) =>
  answerPicture(await paint(readPicture(props.file), { width: PAINTING_WIDTH }));
