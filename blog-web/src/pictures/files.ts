import { readdirSync, readFileSync } from "node:fs";

/** Where the pictures of posts are, as their authors made them. */
const FOLDER = "public/images/posts/";

/** The name of FILE without its ending. */
export const stemOf = (file: string) => file.replace(/\.[^.]+$/, "");

/** Every picture that a post may use. */
export const pictureFiles = () => readdirSync(FOLDER).sort();

export const readPicture = (file: string) => readFileSync(`${FOLDER}${file}`);

export const originalOf = (file: string) => `/images/posts/${file}`;
