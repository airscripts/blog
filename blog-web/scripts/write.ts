/** Starts a new post: `pnpm write note "A Title" foss`. */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

import { draftOf } from "../src/data/draft.ts";
import { type Kind, KINDS } from "../src/data/kinds.ts";

const [kind, title, topic] = process.argv.slice(2);

if (!KINDS.includes(kind as Kind) || !title || !topic) {
  console.error(`Use it as: pnpm write <${KINDS.join("|")}> "A Title" <topic>`);
  process.exit(2);
}

// The day where the author is, not the one in Greenwich.
const day = new Date().toLocaleDateString("sv-SE");
const { path, text } = draftOf({ kind: kind as Kind, title, topic, day });

mkdirSync(dirname(path), { recursive: true });
// Never over a post that is there.
writeFileSync(path, text, { flag: "wx" });

console.log(`Write on in blog-web/${path}`);
