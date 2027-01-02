# AGENTS.reference.md

## Provenance And Decisions

- Agentskill Version: `2.1.0`.
- Evidence Schema Version: `4`.
- Repository Revision: `2f51ef1edaeee90dab513e899c08816c3b4605a7`.
- Configuration: default signature enabled.
- Maintainer-Confirmed Decisions: the design and the shore; the feather book as a sibling of the Plume; four kinds of posts; a
  flair for who wrote a post; repainted pictures; own posts in the center and links to other platforms; no
  messages and no newsletter; all posts of version 1 with their addresses (2027-01-01).
- Implementation Decisions: the drawings are a cut copy from the site until the shared kit of
  the brand repository exists; code goes online by tag, and texts as soon as they are on `main`; pictures are
  painted by the build, so a post needs no tool.
- Unresolved Uncertainty: Lighthouse is measured by hand only.

## Evidence

Agentskill 2.1.0 scopes and evidence (schema 4), with signature auto and standard budget, found the root scope.
`blog-web/` has no guidance of its own, because it holds all the code. Direct inspection covered the TypeScript
and Astro sources, the styles, the configuration, the `Makefile`, `lefthook.yml`, and `.github/workflows`.

---

> Generated and maintained by [Agentskill](https://github.com/airscripts/agentskill).
> Do not touch this file. It is automatically managed by Agentskill.
