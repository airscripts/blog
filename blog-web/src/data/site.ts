/** The name, the person, and the words that describe the blog. */
export const site = {
  title: "Airscript",
  name: "Blog",
  headline: "Notes From The Field",
  description:
    "The journal of Francesco, known as Airscript: open source, life, and what building software teaches.",
  home: "https://www.airscript.it",
  source: "https://github.com/airscripts/blog",
} as const;

/** Who writes here, in the words of schema.org. The rest of the facts are on the website. */
export const person = {
  "@type": "Person",
  name: "Francesco",
  alternateName: site.title,
  url: site.home,
} as const;
