import type { Sign } from "../world/signs";

/** What a post can be, from the longest to the shortest. */
export const KINDS = ["article", "note", "link", "learned"] as const;

export type Kind = (typeof KINDS)[number];

export const KIND_NAMES: Record<Kind, { one: string; many: string }> = {
  article: { one: "Article", many: "Articles" },
  note: { one: "Note", many: "Notes" },
  link: { one: "Link", many: "Links" },
  learned: { one: "Today I Learned", many: "Today I Learned" },
};

/** What stands in a list in place of a cover. */
export const KIND_SIGNS: Record<Kind, Sign> = {
  article: "feather",
  note: "feather",
  link: "talk",
  learned: "gears",
};
