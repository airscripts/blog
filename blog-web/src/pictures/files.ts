import { readdirSync, readFileSync } from "node:fs";

/** Where the pictures of posts are, as their authors made them. */
const FOLDER = "public/images/posts/";

/** What a picture may be called, so that its name is never a path. */
export const PICTURE = /^[a-z0-9][a-z0-9-]*\.(png|jpe?g|webp)$/;

/** The name of FILE without its ending. */
export const stemOf = (file: string) => file.replace(/\.[^.]+$/, "");

/** Every picture that a post may use. */
export function pictureFiles() {
  const files = readdirSync(FOLDER).sort();
  const names = files.map(stemOf);
  const twin = names.find((name, index) => names.indexOf(name) !== index);

  // Both would get the same painting.
  if (twin) throw new Error(`Two pictures are called ${twin}. Rename one of them.`);

  return files;
}

export function readPicture(file: string) {
  if (!PICTURE.test(file)) throw new Error(`"${file}" is no name of a PNG, JPEG, or WebP file.`);

  return readFileSync(`${FOLDER}${file}`);
}

export const originalOf = (file: string) => `/images/posts/${file}`;
