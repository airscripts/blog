import type { Glyph } from "./glyphs";

interface Share {
  name: string;
  glyph: Glyph;
  url: string;
}

/** Plain links, so no other site hears of a visitor who does not press one. */
export function sharesOf(title: string, address: string): Share[] {
  const url = encodeURIComponent(address);
  const text = encodeURIComponent(title);

  return [
    {
      name: "LinkedIn",
      glyph: "linkedin",
      url: `https://www.linkedin.com/sharing/share-offsite/?url=${url}`,
    },
    { name: "X", glyph: "x", url: `https://x.com/intent/post?text=${text}&url=${url}` },
    {
      name: "Reddit",
      glyph: "reddit",
      url: `https://www.reddit.com/submit?url=${url}&title=${text}`,
    },
    {
      name: "Hacker News",
      glyph: "hackernews",
      url: `https://news.ycombinator.com/submitlink?u=${url}&t=${text}`,
    },
    { name: "Telegram", glyph: "telegram", url: `https://t.me/share/url?url=${url}&text=${text}` },
    { name: "WhatsApp", glyph: "whatsapp", url: `https://wa.me/?text=${text}%20${url}` },
    { name: "Email", glyph: "mail", url: `mailto:?subject=${text}&body=${url}` },
  ];
}
