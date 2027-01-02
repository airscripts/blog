# Blog Web

The posts and the pages, built with Astro as static files. Node.js and its packages live only in this folder. The
[handbook](../blog-handbook/README.md) explains how it works.

```bash
pnpm install
pnpm dev
```

| Command | What It Does |
| --- | --- |
| `pnpm dev` | Serves the pages and follows your changes |
| `pnpm build` | Builds the pages into `dist/` |
| `pnpm preview` | Serves what was built |
| `pnpm verify` | Runs every check: format, lint, types, all tests, and the build |
| `pnpm write` | Starts a new post |
| `pnpm elsewhere` | Gets what is new on other platforms |
| `pnpm icons` | Makes every icon from the logo in `blog-assets/` |
| `pnpm share` | Takes the pictures beside shared links, while `pnpm preview` runs |
| `pnpm screens` | Takes the pictures of the dialog that installs the pages, in the same way |
| `pnpm curtain` | Draws the pixels that fall between two pages |
