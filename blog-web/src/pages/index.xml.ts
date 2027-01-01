import type { APIRoute } from "astro";

import { answer, FEEDS, write } from "../data/feeds";
import { allPosts } from "../data/library";

export const GET: APIRoute = async ({ site }) => answer(write(FEEDS[0]!, await allPosts(), site!));
