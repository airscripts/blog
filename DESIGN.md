# Design

How the blog looks and moves, and why. It belongs to the same family as
[the site](https://github.com/airscripts/site/blob/main/DESIGN.md): the palette Dawn, the same three fonts,
and Pyro. This page holds what is used here. `blog-web/src/styles/global.css` has the values of the pages,
and `blog-web/src/world/palette.ts` those of the drawings. Change them there first, and this file with them.

## Logo

An open book whose two pages are the vanes of a feather, held at an angle as one holds a book. It stands beside the
A of the site and the chain of Links, and has the same cuts in its rim and the same colors, from yellow at the top to
violet at the foot. The files are in [blog-assets](blog-assets/README.md).

- Leave free space around it, a quarter of its height at least.
- On a picture it stands on a square of ink, never on the sky.
- Where only one color is possible, use the black or the white one.
- Do not turn it, stretch it, or add an outline or a shadow.
- At 32 pixels and less use the favicon, which has fewer cuts.

## Colors

Ink `#1d1238`, pink `#ff85b7`, hot pink `#ff5c9f`, and yellow `#ffd447`. Pages use roles such as `--text`,
`--panel`, or `--line`, and the night only changes what those mean.

| Pair | Day | Ratio | Night | Ratio |
| --- | --- | --- | --- | --- |
| Text On Paper | `#1d1238` on `#ffffff` | 17.5 | `#ffffff` on `#1d1238` | 17.5 |
| Quiet Text On Paper | `#5d4a80` on `#ffffff` | 7.5 | `#c9b8e8` on `#1d1238` | 9.6 |
| A Topic On Paper | `#b3135c` on `#ffffff` | 6.6 | `#ff85b7` on `#1d1238` | 7.7 |
| Text On The Top Of The Sky | `#1d1238` on `#ff85b7` | 7.7 | `#ffffff` on `#341576` | 13.8 |
| Text On What Is Pointed At | `#1d1238` on `#ffd447` | 12.3 | `#1d1238` on `#ffd447` | 12.3 |
| Frame On The Sky | `#1d1238` on `#ff85b7` | 7.7 | `#ff85b7` on `#341576` | 6.1 |

## Type

- **Jersey 10** for titles and names, from 1.5 rem up, because its pixels blur when they are small.
- **Space Grotesk** for sentences.
- **JetBrains Mono** for facts, code, the bar, and buttons.

The fonts come with the pages, so no other server hears of a visitor.

## Layout

- **One column for reading.** At most 42 rem wide. The list of parts and the ways to share stand beside it where
  there is room, and around it where not.
- **One size.** All entries of a list are equal, and so are all lines about other platforms, all feeds, and all
  buttons of a group, whatever they hold.
- Lines and frames are 3 pixels wide, corners are square, and shadows are hard.
- Controls are at least 44 pixels high.
- Everything works from 320 pixels up, and with text at 200 percent.

## Pages

- **Home:** a strip of the shore with a greeting, the newest post, a few older ones, and what was written
  elsewhere.
- **The archive:** everything by year. Words and a kind decide what it shows.
- **A topic:** its posts, and a feed of its own.
- **A post:** topic, day, and minutes on one line above the title. Below the summary, on a line of its own, who
  wrote it and how many words it has. Then the cover, the text, and two ways to answer.
- **Links to other sites** open in a new tab and tell a screen reader so. Links inside never do.

## Pictures

- Every picture of a post is repainted in nine colors of dawn when the blog is built, its pixels as large as those
  of the landscape. It leads to the original.
- A list shows a smaller painting, which may come closer so that one sees what it is. A post without a cover shows
  the sign of its kind.
- Other sites show the painting of a post with the logo in its corner.

## The Shore

- **The shore** is this blog's own place in the world of Pyro: a calm lake in the jungle, where long-necks drink far
  away. Pyro walks along it, and its tracks stay in the mud. So does what one writes.
- Nothing in a landscape is made by humans, each has one idea, and what lies behind Pyro stays calm.
- The sun or moon, the nearer long-neck, and Pyro answer to a click.
- The bubble over Pyro never covers a word.
- Pyro never carries information that the text does not have.

## Motion

- Nothing moves in a text. Around it, things rise into place once, when one scrolls to them.
- **The bar** turns to glass once a page moves below it, unless somebody asked for less transparency.
- Pyro runs along the top as far as one has read, and lava rises in the way back to the top.
- What a finger touches goes down two pixels, in place of the colored box that browsers lay over it.
- The sun and the moon trade places, and the page follows once the light has changed.
- Pages change behind a curtain of falling pixels, where the browser can do that.
- Whoever asks for less motion gets still pictures, no curtain, and answers at once.
