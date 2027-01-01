# Architecture

The blog is a folder of static files. There is no server, no database, and no framework in the browser: Astro
builds the pages, and small TypeScript modules bring them to life.

## What Lies Where

| Path in `blog-web/` | Holds |
| --- | --- |
| `src/content/posts/` | The posts |
| `src/data/` | Kinds, topics, feeds, covers, and posts on other platforms |
| `src/pictures/`, `src/markdown/` | How a picture is repainted, and what a text becomes |
| `src/pages/`, `src/layouts/`, `src/components/` | The pages, their frame, and what they share |
| `src/styles/` | The styles. `global.css` holds the values that all others use |
| `src/scripts/` | What starts in the browser, one module for each part of a page |
| `src/world/` | The tools for pixel drawings, the shore, the signs, and Pyro |
| `src/hero/` | What Pyro does |
| `scripts/` | Tools: a new post, other platforms, icons, shared pictures, the curtain, the offline worker |
| `offline/` | What answers in the browser when there is no connection |
| `tests/`, `e2e/` | Checks of the built files, and tests in a real browser |

`src/world/` and much around it began as a copy from [the site](https://github.com/airscripts/site), cut down to
what is used here. Only `world/raptor/` is whole, so that Pyro can be compared
with the original line by line. The two are released apart, so a fix in one of them has to be carried to the other
by hand.

## How A Page Comes To Life

1. The page works as it arrives: texts, links, and headings are in the HTML.
2. A script looks for its part of the page and starts, or does nothing when the part is not there.
3. One clock (`scripts/clock.ts`) gives all drawings the time. They rest while the page is hidden,
   and stand still for whoever asks for less motion.
4. The screen sets the pace (`scripts/rhythm.ts`): 120 pictures a second where it can show them, 60 where
   that is too much work, and never fewer than 30 on purpose. So nothing may count pictures. Move things
   by the seconds that have passed, or by `view.pace`.

## Speed

- A picture is painted once and kept. Large ones are painted ahead, one in a task of its own, so that
  no task blocks the page.
- A part of the landscape is kept as numbered tones. A new light only gives the tones other colors, so the
  sunset stays smooth.
- The woods, the lake, and its shore stand still, so each is one picture of numbered tones (`world/backdrop.ts`).
- Styles of a page are part of its HTML.

## Without A Connection

The blog can be installed, and every page works offline after one visit.

- `blog-web/offline/worker.js` runs beside the pages and answers for them. The build (`scripts/offline.ts`)
  gives it the list of files to save and a version that changes with any of them.
- `src/scripts/offline.ts` starts it three seconds after a page has loaded, and never for whoever asked their
  browser to save data.
- Pages come from the network first, so a new version always wins. The saved one shows when there is no
  connection, or no answer within three seconds. Files with a hash in their name never change, so they come
  from the saved ones first.
- A new version is saved as a whole beside the old one, which goes when its last page is closed.
- Every page is saved, with the paintings it shows but without the originals. A test in `tests/` finds what is
  missing, and says when it becomes too much.
- The browser decides when it offers to install the pages. `src/scripts/install.ts` then shows a button in
  the footer, and leaves the banner of the browser alone. iPhones install from their Share menu only.
- `pnpm screens` takes the pictures of the dialog, which the manifest names.
- **To switch it off:** set `IS_OFFLINE` in `offline/switch.ts` to `false` and release. Every browser then
  forgets what it saved. Never just delete the worker, because browsers would keep it.

### What Version 1 Left Behind

Browsers may still have two workers of version 1. The one at `/sw.js` showed saved pages before it asked for new
ones, so the new worker takes its place at once and clears its stores. The one at `/js/notifications/worker.js`
waited for messages of another company. Every page removes it, and `offline/forget.js` stands at its address. Keep
both for some years.

## Pictures

`src/pages/images/` has a route for each painting: `covers/` for posts, `small/` for lists, `painted/` for pictures
in a text, and `share/covers/` for other sites. All come from `src/pictures/paint.ts` during the build, which maps
the light of a picture to nine colors. The originals in `public/images/posts/` are never changed.

## Privacy And Safety

- The security policy in `astro.config.mjs` allows own files and nothing else: no inline script
  without its hash, no other origin.
- Texts reach the page as text, never as HTML.
- The browser remembers the light in `localStorage`, and checks it when it is read, because anybody can
  change it. A copy of the public files is in its cache, and nothing about the visitor.
