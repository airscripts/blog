# Development

## Set Up

You need Node.js 24 and pnpm. In `blog-web/`:

```bash
pnpm install
pnpm exec playwright install chromium
pnpm dev
```

`lefthook install` in the root runs all checks before each commit.

## Check

`make precommit` in the root runs everything that CI runs:

| Command in `blog-web/` | Checks |
| --- | --- |
| `pnpm format:check` | The format |
| `pnpm lint` | Lint, and the types of every file |
| `pnpm test` | The rules, without a browser |
| `pnpm test:integration` | What was built: addresses old and new, feeds, the security policy, links, sizes |
| `pnpm test:e2e` | The pages in a real browser, as a desktop and as a phone |

The browser tests use the files in `dist/`, so build first.

## What Must Not Get Worse

- **Accessibility:** every page passes the rules of WCAG 2.2 AA, by day and by night. The browser tests
  check that. Try a new part with the keyboard alone, with text at 200 percent, at 320 pixels, and with
  less motion.
- **Lighthouse:** 100 in every category on every page, on a phone and on a desktop. CI does not
  measure it, so run it on the built pages before a pull request.
- **Boxes:** what repeats has one size, whatever it holds.

## Write Code

- Give each module one subject and a name for it. There is no `utils`.
- Keep rules apart from the page, and pass the time and chance in, so a test can decide both.
- A comment says why. What the code does, the code says.
- A new text for people follows [COPYWRITING.md](../COPYWRITING.md).
