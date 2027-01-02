# Writing

A post is one Markdown file in `blog-web/src/content/posts/`, in the folder of its topic. Its address follows
from both names, so never rename one that was online.

## Start A Post

In `blog-web/`:

```bash
pnpm write note "A Title" foss
```

The kind is `article`, `note`, `link`, or `learned`. The command makes the file and says where it is. Fill in the
summary, write, and look at it with `pnpm dev`.

| Field | Holds |
| --- | --- |
| `title`, `summary` | What lists, feeds, and shared links show. Both are needed |
| `date` | The day it was written |
| `kind` | One of the four kinds |
| `topic` | One or two lowercase words. Its page and its feed follow |
| `tags` | More words that the archive finds it by |
| `origin` | Who wrote it: `hand`, `assisted`, or `machine`. Without it the post shows no flair |
| `link` | The address that a post of the kind `link` is about |
| `cover` | A picture, as below |

A field that is wrong or unknown stops the build and says which one it is.

## Pictures

Put the original in `blog-web/public/images/posts/`: a PNG, JPEG, or WebP file with a name of its own, in lowercase
letters, numbers, and lines. The build repaints it, so nothing
else is to do.

As a cover:

```yaml
cover:
  file: picture.png
  alt: "What one sees in it"
  zoom: 1.7 # lists show only the middle, so many times larger
  invert: true # for a dark drawing on a white ground
```

In a text: `![What one sees in it](/images/posts/picture.png)`. It leads to the original, so a picture with small
words can still be read. HTML in a text stops the build.

Originals are public. Look what is in them before you add one.

## Put It Online

A text that is on `main` goes online by itself, with the code of the newest version. A short post can be pushed
there, and an article goes through a pull request. Two minutes of checks come first, and a text that breaks one
stays offline.

To take a text back, remove it from `main` in the same commit that adds a line for its address to
`public/_redirects`, such as `/posts/foss/a-title/ /archives/ 301`. The lines of old tags that only led to it change
then, too. The checks say which ones. Its picture stays public until you remove it as well.

## Other Platforms

Posts on other platforms are not copied. `pnpm elsewhere` saves their titles and addresses in
`src/data/elsewhere.json`. A release does that by itself, and so does a run each morning. A new platform gets an
entry in `src/data/platforms.ts`.
