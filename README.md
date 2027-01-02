# Blog

[![Checks](https://img.shields.io/github/actions/workflow/status/airscripts/blog/main.yml?branch=main&label=Checks&color=5b2e91)](https://github.com/airscripts/blog/actions/workflows/main.yml?query=branch%3Amain)
[![Live](https://img.shields.io/badge/Live-blog.airscript.it-ff5c9f)](https://blog.airscript.it)
[![Astro](https://img.shields.io/badge/Built%20With-Astro-ff9a5c)](https://astro.build)
[![License: MIT](https://img.shields.io/badge/License-MIT-ffcb4f)](LICENSE)

[![Blog: notes from the field](blog-assets/brand/png/blog-cover.png)](https://blog.airscript.it)

The field journal of Airscript: open source, life, and what building software teaches. Pyro, a pyroraptor,
leaves its tracks beside mine.

- **Four kinds of posts:** articles, notes, links, and things learned today
- **[The archive](https://blog.airscript.it/archives/):** everything in one place, with what I wrote on other
  platforms
- **[Feeds](https://blog.airscript.it/subscribe/):** one for everything, and one for each kind and topic
- **Honest:** each post says who wrote it, a person, a person with AI, or AI

No cookies, no tracking, and nothing loaded from anywhere else. It works offline, too.

## Run It

You need Node.js 24 and pnpm.

```bash
git clone https://github.com/airscripts/blog.git
cd blog/blog-web
pnpm install
pnpm dev
```

`pnpm write note "A Title" foss` starts a new post, and `make precommit` in the root runs every check.

## Find Your Way

| Place | Holds |
| --- | --- |
| [`blog-web/`](blog-web/README.md) | The posts and the pages, with their tests and their tools |
| [`blog-assets/`](blog-assets/README.md) | The logo and the cover |
| [`blog-handbook/`](blog-handbook/README.md) | How to write, and how it is built, changed, and put online |
| [`PRODUCT.md`](PRODUCT.md) | What it stands for |
| [`DESIGN.md`](DESIGN.md) | How it looks, and why |
| [`COPYWRITING.md`](COPYWRITING.md) | How it speaks |

Its siblings are [my site](https://github.com/airscripts/site) and [my links](https://github.com/airscripts/links).

## Contribute

Ideas and bugs are welcome as [issues](https://github.com/airscripts/blog/issues). The
[contribution guidelines](CONTRIBUTING.md) say how.

## Support

If you like my work, leave a star, share it, or give something back on
[GitHub Sponsors](https://github.com/sponsors/airscripts) or [Ko-fi](https://ko-fi.com/airscript).

## License

The code is under the [MIT license](LICENSE). The texts of the posts are under
[Creative Commons Attribution 4.0](LICENSE_CC_BY_4.0): share them, and say who wrote them. The name, the logo,
and the portrait are not part of either, and a picture in a post may belong to somebody else.
