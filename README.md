# bullet-hero/frontend

Companion website for **Bullet Hero** — a rhythm / bullet-hell hybrid built as an engine for the
genre. The Unity client and the [SDK](https://github.com/bullet-hero/sdk) live in their own
repositories.

The site is a landing page, user-facing documentation, public notes and documents, and a download
page. Every page is a markdown file under `content/`, compiled at build time and prerendered to
static HTML.

## Quick start

```bash
pnpm install
pnpm dev
```

## Writing content

`content/` is a valid Obsidian vault — open that folder as the vault root and write normally.

```
content/
  en/
    docs/index.md              -> /en/docs
    docs/1_game/index.md       -> /en/docs/game
    docs/1_game/2_controls.md  -> /en/docs/game/controls   (N_ sets the sidebar order)
    notes/cookie-policy.md     -> /en/notes/cookie-policy
    download.md                -> /en/download
  ru/…                         same shape, Russian
  assets/                      images, embedded as ![[file.png]]
```

Frontmatter is `title` and `date`, plus optional `tags`:

```markdown
---
title: Welcome
date: 2026-09-17
---
```

`[[wiki-links]]`, `> [!NOTE]` callouts, `==highlights==`, GFM tables and fenced code all work. A page
with no Russian translation falls back to English and says so. Unresolved links are reported as a
build warning.

### Values and UI labels

A number or an interface label that several pages show is written once and referenced:

- `{{v:avatar.dash-time}}` — a value from `content/values.yaml` (flat dotted keys, no language). A
  quoted value is a string and is inserted as is; an unquoted one must be a number and is formatted
  for the page's language: its decimal mark, no grouping below 10 000, as many decimals as written
  (`0.15` → `0,15` on a Russian page).
- `{{ui:settings_title}}` — the game's label from `content/game/<lang>.yaml` in the page's own
  language, as plain text: rich-text tags removed, line breaks collapsed to a space.
- `\{{` — a literal `{{`, never substituted.

Placeholders are filled in before markdown is parsed, so they work in prose, headings, tables, links,
callouts, inline code, code blocks and the frontmatter `title`. An unknown key fails the build with
the page, line and key. Obsidian shows the raw placeholder.

The values and the labels belong to the docs repo; this repo only substitutes them
(`plugins/values.ts`, tests in `plugins/values.test.ts`, run with `pnpm test`).

## Build and deploy

```bash
pnpm build     # typecheck, bundle, prerender every route, precompress
pnpm preview   # serve dist/

docker build -t bh-site .
docker run --rm -p 8080:80 bh-site
```

nginx redirects a prefix-less URL to `/en` or `/ru` based on the reader's cookie, then
`Accept-Language`. Set `SITE_ORIGIN` at build time to put the real domain into canonical URLs, Open
Graph tags and the sitemap.

## Versioning

The Bullet Hero complex uses a letter prefix per component: game `gv`, SDK `sv`, site `fv`, backend
`bv`. The site's version is `version.fv` in `content/values.yaml` (docs repo) and is shown in the footer.
