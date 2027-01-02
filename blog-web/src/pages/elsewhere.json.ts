import type { APIRoute } from "astro";

import elsewhere from "../data/elsewhere.json";

/** What is known of other platforms, for the next build when one of them does not answer. */
export const GET: APIRoute = () => Response.json(elsewhere);
