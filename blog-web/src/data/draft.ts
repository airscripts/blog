import type { Kind } from "./kinds";
import { slugOf, TOPIC } from "./topics.ts";

interface Draft {
  kind: Kind;
  title: string;
  topic: string;
  /** The day it is written, such as 2027-01-31. */
  day: string;
}

/** The last part of an address: plain letters and numbers, with a line between the words. */
export const addressPart = (title: string) =>
  title
    .normalize("NFD")
    .replace(/[\u0300-\u036f'\u2019]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Where a new post belongs, and what stands in it before its author writes. */
export function draftOf({ kind, title, topic, day }: Draft) {
  const part = addressPart(title);
  const name = topic.toLowerCase();

  if (!part) throw new Error("A title needs a letter or a number.");

  if (!TOPIC.test(name)) throw new Error("A topic is one or two words of letters and numbers.");

  const lines = [
    "---",
    `title: ${JSON.stringify(title)}`,
    "# One sentence for lists and shared links. The blog does not build without it.",
    'summary: ""',
    `date: ${day}`,
    `kind: ${kind}`,
    "# Who writes it: hand, assisted, or machine.",
    "# origin: hand",
    `topic: ${name}`,
    "tags: []",
    ...(kind === "link" ? ["# The address it is about.", 'link: ""'] : []),
    ...(kind === "article"
      ? ["# A file in public/images/posts.", "# cover:", "#   file: picture.png", '#   alt: ""']
      : []),
    "---",
    "",
    "",
  ];

  return { path: `src/content/posts/${slugOf(name)}/${part}.md`, text: lines.join("\n") };
}
