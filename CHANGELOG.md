# Changelog

All notable changes to the blog are documented here using
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and
[Semantic Versioning](https://semver.org/spec/v2.0.0.html). Versions before 2.0.0 keep their own form.

## [Unreleased]

## [2.0.0] - 2027-01-02

### Added

- A new look: a field journal by day and by night, where Pyro, a pyroraptor, leaves its tracks at a lake.
- Four kinds of posts: articles, notes, links, and things learned today.
- A feed for each kind and each topic, beside the one for everything, and a page that explains them.
- A line below each summary that says who wrote a post, and how many words it has.
- Buttons to share a post and to copy its link, its code, or a feed.
- What was written on other platforms, as links in one place.
- Pictures in the colors of dawn. Each leads to its original.
- A bar of glass once the page moves below it, and a way back to the top.
- The blog can be installed, and every post can be read offline after one visit.

### Changed

- The archive finds posts by words and by kind, in place of a search of its own.
- Categories are topics now, and tags are words that the archive finds. The old addresses lead there.
- About Airscript is on www.airscript.it now.
- The blog is built with Astro in place of Hugo.

### Removed

- Messages in the browser, and the company that sent them. Nothing comes from another origin any more.
- The Docker image.

# 1.12.0

## What's Changed
* feat: add new blog posts
* ci: deploy the blog to Cloudflare Pages from GitHub Actions
* ci: run the tests and publish the Docker image from GitHub Actions, retiring CircleCI and Vercel
* refactor: refresh the logo, the about section and older posts
* perf: optimize images
* deps: update the dependencies and the devcontainer base image
* fix: small typo and build fixes

**Full Changelog**: https://github.com/airscripts/blog/compare/v1.11.0...v1.12.0  
&nbsp;

# 1.11.0

## What's Changed
* refactor!: remove italian language

**Full Changelog**: https://github.com/Airscripts/blog/compare/v1.10.0...v1.11.0  
&nbsp;

# 1.10.0

## What's Changed
* feat: automatic devcontainers.json verify by @Airscripts in https://github.com/Airscripts/blog/pull/44

**Full Changelog**: https://github.com/Airscripts/blog/compare/v1.9.0...v1.10.0  
&nbsp;

# 1.9.0

## What's Changed
* feat: add dev container setup by @Airscripts
* feat: add dev container teardown by @Airscripts

**Full Changelog**: https://github.com/Airscripts/blog/compare/v1.8.0...v1.9.0  
&nbsp;

# 1.8.0

## What's Changed
* feat: add hamburger menu support by @Airscripts

**Full Changelog**: https://github.com/Airscripts/blog/compare/v1.7.0...v1.8.0  
&nbsp;

# 1.7.0

## What's Changed
* fix: add identifier in order to use keyboard shortcut for search by @Airscripts in https://github.com/Airscripts/blog/pull/36
* feat: add push notifications support by @Airscripts in https://github.com/Airscripts/blog/pull/37
* feat: add http security headers by @Airscripts in https://github.com/Airscripts/blog/pull/38

**Full Changelog**: https://github.com/Airscripts/blog/compare/v1.6.0...v1.7.0  
&nbsp;

# 1.6.0

## What's Changed
* feat(hooks): add pre-commit git hook by @Airscripts in https://github.com/Airscripts/blog/pull/33
* feat: add pwa support by @Airscripts in https://github.com/Airscripts/blog/pull/34

**Full Changelog**: https://github.com/Airscripts/blog/compare/v1.5.0...v1.6.0  
&nbsp;

# 1.5.0

## What's Changed
* feat: implement use of make by @Airscripts in https://github.com/Airscripts/blog/pull/22
* feat(ci): add automatic tests by @Airscripts in https://github.com/Airscripts/blog/pull/23
* refactor(ci): reorganize jobs by @Airscripts in https://github.com/Airscripts/blog/pull/25
* refactor(docker): collapse tests Dockerfiles into single one by @Airscripts in https://github.com/Airscripts/blog/pull/26
* feat(ci): specify resource classes in CI's jobs by @Airscripts in https://github.com/Airscripts/blog/pull/27
* feat(ci): add resource_class to setup workflow job by @Airscripts in https://github.com/Airscripts/blog/pull/28
* refactor(docker): refactor both blog and tests Dockerfiles by @Airscripts in https://github.com/Airscripts/blog/pull/29
* feat(docker): add ci Dockerfile by @Airscripts in https://github.com/Airscripts/blog/pull/30
* feat: add JP's quote in home by @spagno in https://github.com/Airscripts/blog/pull/31

## New Contributors
* @spagno made their first contribution in https://github.com/Airscripts/blog/pull/31

**Full Changelog**: https://github.com/Airscripts/blog/compare/v1.4.0...v1.5.0  
&nbsp;

# 1.4.0

## What's Changed
* fix(docker): fix missing submodules inside docker-compose by @Airscripts in https://github.com/Airscripts/blog/pull/20

**Full Changelog**: https://github.com/Airscripts/blog/compare/v1.3.0...v1.4.0  
&nbsp;

# 1.3.0

## What's Changed
* fix(content): add missing link to github repository by @Airscripts in https://github.com/Airscripts/blog/pull/17
* feat: add home page by @Airscripts in https://github.com/Airscripts/blog/pull/18

**Full Changelog**: https://github.com/Airscripts/blog/compare/v1.2.1...v1.3.0  
&nbsp;

# 1.2.1

## What's Changed
- fix(docker): temporarily remove git submodule from Dockerfile

**Full Changelog**: https://github.com/Airscripts/blog/compare/v1.2.0...v1.2.1  
&nbsp;

# 1.2.0

## What's Changed
* refactor: change base image for blog.Dockerfile by @Airscripts in https://github.com/Airscripts/blog/pull/12

**Full Changelog**: https://github.com/Airscripts/blog/compare/v1.1.0...v1.2.0  
&nbsp;

# 1.1.0

## What's Changed
* feat: add logo and favicon by @Airscripts in https://github.com/Airscripts/blog/pull/8
* refactor(ci): add persistency to build job by @Airscripts in https://github.com/Airscripts/blog/pull/9
* fix(ci): add missing attach workspace to deploy job by @Airscripts in https://github.com/Airscripts/blog/pull/10
* feat(docker): add docker support and publish workflow by @Airscripts in https://github.com/Airscripts/blog/pull/11

**Full Changelog**: https://github.com/Airscripts/blog/compare/v1.0.0...v1.1.0  
&nbsp;

# 1.0.0

## What's Changed
* chore: add circleci config.yml by @Airscripts in https://github.com/Airscripts/blog/pull/1
* chore(ci): add verify, build and deploy workflows by @Airscripts in https://github.com/Airscripts/blog/pull/3
* fix(ci): add missing update on git submodules in deploy workflow by @Airscripts in https://github.com/Airscripts/blog/pull/4
* chore: add various files to repo such as CONTRIBUTING.md and others by @Airscripts in https://github.com/Airscripts/blog/pull/5
* chore(ci): add update on git submodules in build job by @Airscripts in https://github.com/Airscripts/blog/pull/6
* repo: initialize repository

## New Contributors
* @Airscripts made their first contribution in https://github.com/Airscripts/blog/pull/1

**Full Changelog**: https://github.com/Airscripts/blog/commits/1.0.0

[Unreleased]: https://github.com/airscripts/blog/compare/v2.0.0...HEAD
[2.0.0]: https://github.com/airscripts/blog/compare/v1.12.0...v2.0.0
