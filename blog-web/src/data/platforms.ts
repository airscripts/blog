/** What `elsewhere.json` holds for each post on another platform. */
export interface Entry {
  platform: string;
  title: string;
  url: string;
  date: string;
}

export interface Platform {
  name: string;
  /** Where the list of posts is. */
  list: string;
  /** How the address of each post starts. Anything else is not a post of this platform. */
  home: string;
  read: (text: string) => Found[];
}

interface Found {
  title: unknown;
  url: unknown;
  date: unknown;
}

function readDevTo(text: string): Found[] {
  const articles: unknown = JSON.parse(text);

  if (!Array.isArray(articles)) throw new Error("the answer is not a list");

  return articles.map((article: Record<string, unknown>) => ({
    title: article.title,
    url: article.url,
    date: article.published_at,
  }));
}

/** Where Airscript writes beside this blog. A new place gets a line here, and a way to read its list. */
export const PLATFORMS: readonly Platform[] = [
  {
    name: "dev.to",
    list: "https://dev.to/api/articles?username=airscript&per_page=100",
    home: "https://dev.to/airscript/",
    read: readDevTo,
  },
];

/** The posts of a PLATFORM in TEXT, which may hold anything. What is no post is left out. */
export function readPosts({ name, home, read }: Platform, text: string): Entry[] {
  const posts = read(text).flatMap(({ title, url, date }): Entry[] => {
    const day = new Date(String(date));

    if (typeof title !== "string" || !title.trim()) return [];
    if (typeof url !== "string" || !url.startsWith(home)) return [];
    if (Number.isNaN(day.getTime())) return [];

    return [{ platform: name, title: title.trim(), url, date: day.toISOString().slice(0, 10) }];
  });

  if (posts.length === 0) throw new Error("the answer has no posts");

  return posts;
}
