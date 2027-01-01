# Release

## Put It Online

Code goes online with a version only. Pull requests and `main` are checked, built, and tested, so merging code is
safe and changes nothing that people see. Texts and their pictures are different: see
[Writing](writing.md#put-it-online).

1. On `main`, [CHANGELOG.md](../CHANGELOG.md) has a section for the version with its date, and
   `blog-web/package.json` has the same number. Otherwise the release stops before anything goes online.
2. Tag that commit with a `v` and the number, and push the tag: `git tag v2.0.1 && git push origin v2.0.1`.
3. The tag is built and tested once more, and the tested files go to Cloudflare Pages.
4. The section of the changelog becomes the release on GitHub.

A release takes the texts from `main`, and never those of its tag. So a version that is released again does not
lose a newer post.

`.github/workflows/main.yml` decides what runs for a change, and `release.yml` for a version. Each step has
a file of its own beside them:

| File | Does |
| --- | --- |
| `check.yml` | The format, lint, types, and unit tests |
| `build.yml` | Builds the pages and tests what was built |
| `test.yml` | Tests the built files in a browser |
| `deploy.yml` | Puts the same files online, only for a version |

A text goes online with the latest release on GitHub. A version whose run failed or was cancelled has no release,
so no text brings it online.

Releases run one after the other, and only the newest one waits. When a tag was cancelled that way, start its
run again. It stops when a newer version is online by then.

`.github/scripts/version.sh` finds the commit of a version, and refuses one that is not on `main`.
`notes.sh` beside it takes the notes of a version out of the changelog.
Dependabot opens pull requests for packages each week and for actions each month.

What the first three need first is in `.github/actions/setup`. Actions are pinned to a commit, so nobody
can change them from outside.

The last step of the deployment waits until the new files answer at the address of the project. When it does
not, the run fails and no release appears on GitHub.

## Once, For A New Host

- A Cloudflare Pages project called `blog` whose production branch is `main`. With another branch, a
  deployment would only be a preview.
- `blog.airscript.it` as a custom domain of that project, with a `CNAME` record to its `pages.dev` address.
- Two secrets of the repository: `CLOUDFLARE_API_TOKEN`, which may only edit Pages, and
  `CLOUDFLARE_ACCOUNT_ID`.

## Look After It

1. Open https://blog.airscript.it by day and by night, on a phone and on a desktop.
2. Open `/robots.txt`, `/sitemap-index.xml`, and `/llms.txt`.
3. Open an old address, such as `/categories/foss/`, `/tags/dark-souls/`, and `/about/`.
4. Share a link in a private chat, and look at its picture. Other sites keep an old picture for some time.

## Go Back

Run the Release workflow by hand with the version before. That makes it the latest release, so texts go online with
it from then on. Then fix the mistake on `main` and tag a new version.
When it has to be quicker, choose an earlier deployment on the Cloudflare Pages dashboard and roll back to it. Run the workflow
as well, because the next text or the next morning would bring the mistake back.

Browsers keep a saved copy of the pages. When that is what went wrong, going back does not remove it: see how to
switch it off in [Architecture](architecture.md#without-a-connection).

## Versions

The changelog follows Keep a Changelog. A change that people notice gets a line under `Unreleased`, below
Added, Changed, Deprecated, Removed, Fixed, or Security, in words that a visitor understands. The pull
request that raises the version moves these lines into its section.

A version is a number such as 2.0.1, and its tag is `v2.0.1`. Addresses that were online once keep
working: add `public/_redirects`.
