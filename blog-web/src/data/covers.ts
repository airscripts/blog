import { originalOf, pictureFiles, readPicture, stemOf } from "../pictures/files";
import type { Look } from "../pictures/paint";
import { paint } from "../pictures/paint";
import { allPosts } from "./library";
import { type Post } from "./posts";

/** The addresses of the cover of POST: as it was, and repainted in the colors of dawn. */
export function coverOf({ data: { cover } }: Post) {
  if (!cover) return undefined;

  const name = stemOf(cover.file);

  return {
    original: originalOf(cover.file),
    painting: `/images/covers/${name}.png`,
    small: `/images/small/${name}.png`,
    alt: cover.alt,
  };
}

/** One route for the cover of each post. */
export async function coverPaths() {
  const covers = new Map<string, NonNullable<Post["data"]["cover"]>>();

  for (const { data } of await allPosts()) {
    if (!data.cover) continue;

    const name = stemOf(data.cover.file);
    const other = covers.get(name);

    if (other && (other.zoom !== data.cover.zoom || other.invert !== data.cover.invert)) {
      throw new Error(`Two posts share the cover ${name}, and want it painted in different ways.`);
    }

    covers.set(name, data.cover);
  }

  return [...covers].map(([name, cover]) => ({ params: { name }, props: { cover } }));
}

/** One route for each picture that stands in a text. */
export async function picturePaths() {
  const texts = (await allPosts()).map(({ body }) => body ?? "");

  return pictureFiles()
    .filter((file) => texts.some((text) => text.includes(originalOf(file))))
    .map((file) => ({ params: { name: stemOf(file) }, props: { file } }));
}

/** Paints COVER in the size of LOOK. Its author may have asked for swapped light. */
export const paintCover = (
  { file, invert }: NonNullable<Post["data"]["cover"]>,
  look: Omit<Look, "invert">,
) => paint(readPicture(file), { ...look, invert });
