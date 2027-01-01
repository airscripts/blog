import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

import { KINDS } from "./data/kinds";
import { ORIGINS } from "./data/origins";
import { TOPIC } from "./data/topics";
import { PICTURE } from "./pictures/files";

const cover = z.strictObject({
  /** A file in `public/images/posts/`. */
  file: z.string().regex(PICTURE, "A picture is the name of a PNG, JPEG, or WebP file."),
  alt: z.string().min(1),
  /** Lists show only the middle, so many times larger. */
  zoom: z.number().min(1).optional(),
  /** Swaps light and dark, for a drawing on a white ground. */
  invert: z.boolean().optional(),
});

const posts = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/posts" }),

  schema: z
    .strictObject({
      title: z.string().min(1),
      summary: z.string().min(1),
      date: z.coerce.date(),
      kind: z.enum(KINDS),
      topic: z
        .string()
        .regex(TOPIC, 'A topic is one or two lowercase words, such as "green bytes".'),
      tags: z.array(z.string()).default([]),
      cover: cover.optional(),
      /** Who wrote it. Only its author knows, so nothing else fills it in. */
      origin: z.enum(ORIGINS).optional(),
      /** What a post of the kind "link" is about. */
      link: z.url({ protocol: /^https$/ }).optional(),
    })
    .refine(({ kind, link }) => (kind === "link") === Boolean(link), {
      message: 'A post of the kind "link" names the address it is about, and no other kind does.',
    }),
});

export const collections = { posts };
