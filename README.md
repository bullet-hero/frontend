# bullet-hero-frontend

Companion website for **Bullet Hero** — a rhythm / bullet-hell hybrid built as an engine for the
genre. The Unity client and the [SDK](https://github.com/vertoker/bullet-hero-sdk) live in their own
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
`bv`. The site's version lives in `package.json` and is shown in the footer.
