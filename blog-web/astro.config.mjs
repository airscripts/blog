// @ts-check
import { satteri } from "@astrojs/markdown-satteri";
import sitemap from "@astrojs/sitemap";
import { defineConfig, fontProviders } from "astro/config";

import { offline } from "./scripts/offline.ts";
import { html } from "./src/markdown/html.ts";
import { links } from "./src/markdown/links.ts";
import { pictures } from "./src/markdown/pictures.ts";
import { tables } from "./src/markdown/tables.ts";

const latin = "./node_modules";

export default defineConfig({
  output: "static",
  site: "https://blog.airscript.it",
  trailingSlash: "always",
  integrations: [sitemap({ filter: (page) => !page.endsWith("/offline/") }), offline()],

  // A page is fetched as soon as its link is in sight, because a finger gives no sign before it
  // presses. Pages are small, and Astro leaves this out on a slow connection and where data is saved.
  prefetch: { prefetchAll: true, defaultStrategy: "viewport" },

  // Self-hosted, with fallback faces of the same size, so text never moves when a font arrives.
  fonts: [
    {
      name: "Jersey 10",
      cssVariable: "--font-pixel",
      provider: fontProviders.local(),
      fallbacks: ["ui-monospace", "monospace"],
      options: {
        variants: [
          {
            src: [`${latin}/@fontsource/jersey-10/files/jersey-10-latin-400-normal.woff2`],
            weight: 400,
            style: "normal",
          },
        ],
      },
    },
    {
      name: "Space Grotesk",
      cssVariable: "--font-text",
      provider: fontProviders.local(),
      fallbacks: ["system-ui", "sans-serif"],
      options: {
        variants: [
          {
            src: [
              `${latin}/@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2`,
            ],
            weight: "400 700",
            style: "normal",
          },
        ],
      },
    },
    {
      name: "JetBrains Mono",
      cssVariable: "--font-mono",
      provider: fontProviders.local(),
      fallbacks: ["ui-monospace", "monospace"],
      options: {
        variants: [
          {
            src: [
              `${latin}/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2`,
            ],
            weight: "100 800",
            style: "normal",
          },
        ],
      },
    },
  ],

  // Astro hashes its own inline styles and scripts, and nothing else may run.
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        "font-src 'self'",
        "connect-src 'self'",
        "base-uri 'self'",
        "form-action 'none'",
        "object-src 'none'",
      ],
    },
  },

  markdown: {
    syntaxHighlight: "prism",
    processor: satteri({ mdastPlugins: [html], hastPlugins: [links, pictures, tables] }),
  },

  build: { inlineStylesheets: "always" },

  // Small scripts would become data: addresses, which the policy blocks.
  vite: { build: { assetsInlineLimit: 0 } },
});
