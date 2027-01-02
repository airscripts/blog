import { readdirSync, readFileSync } from "node:fs";

/** What is built now. A test that names a post would stop the day when that post is taken back. */
const posts = readdirSync("dist/posts", { recursive: true, encoding: "utf8" })
  .filter((path) => path.endsWith("index.html"))
  .sort()
  .map((path) => ({
    address: `/posts/${path.slice(0, -"index.html".length)}`,
    html: readFileSync(`dist/posts/${path}`, "utf8"),
  }));

function firstWith(...parts: RegExp[]) {
  const post = posts.find(({ html }) => parts.every((part) => part.test(html)));

  if (!post) throw new Error(`No post has ${parts.join(" and ")}, so nothing can be tested.`);

  return post.address;
}

/** A post with code and with a list of at least three parts. */
export const LONG_POST = firstWith(/<pre\b/, /class="parts"(?:.*?<li>){3}/s);

/** A post with a cover. */
export const PAINTED_POST = firstWith(/class="cover"/);
