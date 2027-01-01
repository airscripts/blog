# AGENTS.md

## Mission And Repository Map

The blog of Airscript: static files built with Astro out of Markdown, with a shore where Pyro leaves its tracks.
[PRODUCT.md](PRODUCT.md) holds the principles, [DESIGN.md](DESIGN.md) the look, [COPYWRITING.md](COPYWRITING.md)
the words, and [blog-handbook/](blog-handbook/README.md) how it works.

| Path | Holds |
| --- | --- |
| `blog-web/` | The Astro project, with its tests and tools. All `pnpm` commands run here |
| `blog-web/src/content/posts/` | The posts, in a folder for each topic |
| `blog-web/src/data/` | What is known about posts: kinds, topics, feeds, other platforms |
| `blog-web/src/pictures/`, `blog-web/src/markdown/` | How pictures are repainted, and what a text becomes |
| `blog-web/src/world/` | Pixel drawings, the shore, the signs, and Pyro |
| `blog-web/src/hero/` | What Pyro does |
| `blog-assets/` | The logo: `blog-assets/brand/svg/` holds the sources, and `blog-assets/brand/png/` the exports |
| `blog-handbook/` | Writing, architecture, development, release |

## Non-Negotiables

- Keep WCAG 2.2 AA and Lighthouse 100 in every category, on a phone and on a desktop.
- Collect nothing: no cookies, no analytics, no request to another origin.
- Give what repeats one size, whatever it holds.
- Never change the words of a post, and never say who wrote one unless its author did.
- Write only facts about the person that the owner gave. Never add family names, a birth date, or
  prices, and never write the email address as plain text.
- Keep every address that was online, with a redirect where it moves. `blog-web/tests/version-1.txt` lists
  those of version 1, and grows only.

## Don'ts

- Do not weaken the security policy, or build HTML out of texts.
- Do not edit made files by hand: icons, shared pictures, screens, the curtain,
  `elsewhere.json`, and the exports of the logo.
- Do not add a dependency for what a few lines do.
- Do not use vague `utils`, `helpers`, `common`, `misc`, or `manager` modules.
- Do not merge or tag unless explicitly asked: a version tag puts the blog online, and
  a text that reaches `main` goes online by itself.

## Engineering Principles

- Choose the simplest complete solution, and keep the screen free of clutter.
- Let the page work before a script starts, and let a script do nothing where its part is missing.
- Keep rules apart from the browser, and pass time and chance in, so that tests decide both.
- Read whatever the browser saved as untrusted input, with a limit and a default.
- Paint a picture once, ahead of time, and rest while nobody sees it. Stand still for whoever asks for
  less motion.

## Implementation Conventions

Use TypeScript in strict mode with two spaces and a 100-column limit; Prettier and ESLint decide the rest.
Separate logical phases with blank lines. Comment only to explain a reason. Name things for what they mean
to a reader. Everything is in English, titles are in Title Case, and no text has long dashes, middle dots,
or emojis.

## Testing And Validation

Run `make precommit` before a pull request leaves draft: format, lint, types, unit tests next to the code, checks
of the built files in `blog-web/tests/`, and browser tests in `blog-web/e2e/`. Build before the browser tests. Run
Lighthouse by hand, because CI does not. For documentation-only changes, check links and whitespace.

## Common Change Playbooks

- **A post:** run `pnpm write`, as [Writing](blog-handbook/writing.md) says. Lists, feeds, and pictures follow.
- **Tests of posts:** let them hold for any newer post, because a text is tested with the code of an older
  version.
- **A title, the logo, or the landscape:** run `pnpm icons`, `pnpm share`, or `pnpm screens`, as the handbook
  says.
- **The landscape or Pyro:** look whether [the site](https://github.com/airscripts/site) and
  [Links](https://github.com/airscripts/links) need the same fix.
- **A change that people see:** update `CHANGELOG.md`, and `DESIGN.md` when a rule changes.

## Free Region

## Further Context

Follow [CONTRIBUTING.md](CONTRIBUTING.md) for contributions, and see
[AGENTS.reference.md](AGENTS.reference.md) for decisions and evidence.

---

> Generated and maintained by [Agentskill](https://github.com/airscripts/agentskill).
> Do not touch this file. It is automatically managed by Agentskill.
