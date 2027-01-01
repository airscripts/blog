/** Who wrote a post. The author states it in the post, and nothing guesses it. */
export const ORIGINS = ["hand", "assisted", "machine"] as const;

export type Origin = (typeof ORIGINS)[number];

export const ORIGIN_NAMES: Record<Origin, string> = {
  hand: "Written By Hand",
  assisted: "AI Assisted",
  machine: "Written By AI",
};
