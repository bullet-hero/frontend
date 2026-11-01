# AGENTS.md

This file provides universal guidance to coding agents working in this repository.

## Project overview

Frontend of the companion website for **Bullet Hero** — a rhythm / bullet-hell hybrid game (the Unity
client lives in a separate repository). The site is planned in the style of *osu!* / *Geometry Dash*:
level browsing and sharing, player profiles, leaderboards, community.

Keep the game's framing in mind: Bullet Hero is built as a **universal engine for the genre**, not as
a single game, and its level/save data model is open-sourced at
[bullet-hero/sdk](https://github.com/bullet-hero/sdk). The site consumes that same data
model — prefer generic, data-driven components over per-page special cases.

**Current state: a working bilingual content site.** Landing page, `/docs` with a folder-shaped
sidebar tree, `/notes` (which absorbs articles, public documents and policies — there is no blog),
and `/download`. Every page is a markdown file under `content/`, compiled at build time and
prerendered to static HTML.

## Technical overview

Main philosophy: **no legacy** — only APIs that are new *and* proven stable. Prefer the newest
applicable API over an older one even if the older one is more familiar. This is why the stack sits
on the latest majors across the board.

| Area | Choice |
|---|---|
| Build | Vite 8 + `@vitejs/plugin-react` |
| Language | TypeScript 6, strict bundler mode, `verbatimModuleSyntax`, `erasableSyntaxOnly`, `noEmit` |
| UI | React 19 (`react-jsx` transform, StrictMode) |
| Routing | `react-router` 8 |
| Server state | `@tanstack/react-query` 5 |
| Styling | Tailwind CSS 4 via `@tailwindcss/vite` (CSS-first config, no `tailwind.config.js`) |
| Lint | ESLint 10 flat config + `typescript-eslint`, `react-hooks`, `react-refresh` |
| Format | Prettier 3 |
| Package manager | **pnpm** (`pnpm-lock.yaml` is the lockfile — never introduce `package-lock.json` or `yarn.lock`) |
| Content | `.md` under `content/`, compiled by `@mdx-js/rollup` in `format: 'md'` |
| Markdown extras | `remark-gfm`, Obsidian wiki-links, `==marks==`, callouts, Shiki highlighting |
| Prerender | `scripts/prerender.ts` → static HTML per route, plus sitemap and robots |
| Deploy | Docker + nginx (`Dockerfile`, `nginx.conf`) |

## Commands

```bash
pnpm install          # install dependencies
pnpm dev              # dev server with HMR
pnpm build            # typecheck -> client build -> SSR build -> prerender -> precompress
pnpm build:client     # typecheck + client bundle only, skips the prerender chain
pnpm lint             # eslint .
pnpm test             # Node.js test runner for plugins/*.test.ts
pnpm format           # prettier --write .
pnpm format:check     # prettier --check .
pnpm preview          # serve the built dist/
pnpm clean            # remove dist/ and node_modules/.tmp
```

Tests use the built-in Node.js test runner. Ask before adding a test framework — the choice is
the author's.

`pnpm build` typechecks the whole project via the composite `tsconfig.json` → `tsconfig.app.json`
(`src/`) + `tsconfig.node.json` (config files). A type error fails the build; `tsc -b` alone is the
fast way to check types without bundling.

## Rules

### 1. Code and text first

`.ts`/`.tsx` code and text content (mostly `.md`) are the primary medium — write changes there
whenever the change can live there.

### 2. No commit

**Never commit. Only the author commits.**

If the author ever asks for a commit explicitly, its message carries **no trailers at all** — no
`Co-Authored-By:` or generated-by attribution. The author is the sole author of every commit in this
repo.

### 3. Only English in the repo, only Russian in conversation

Write comments and in-repo text only in English. When talking to the author — chat replies,
explanations, questions — **always respond in Russian**. This is mandatory, not a preference.

**Comment placement is part of this rule, not a style preference:**

- **Never split a declaration from its doc comment.** A `/** ... */` block sits directly on top of the
  declaration it documents, with nothing wedged between them.
- **A long `//` explanation block goes *above* the doc comment**, separated by exactly one blank line
  from everything around it. That separation is what makes it read as a standalone note rather than as
  part of the declaration below.
- **Reserve those blocks for fundamental things** — a non-obvious invariant, a rejected alternative and
  why, a decision that will look like a mistake to the next reader, a cross-file contract that must
  stay in lockstep. Anything smaller belongs inside the doc comment itself, or as a short trailing
  `//`. Don't narrate what the code already says.

### 4. Response style: compressed shorthand

Replies and reasoning to the author use dense telegraphic style, not full prose:

- Drop pronouns, articles, connective filler; use maximally dense phrasing — explain further only if
  asked.
- No politeness, apologies, or filler ("вот ответ", "я думаю", "попробую", "конечно", "подожди").
- Use abbreviations ("т.е.", "т.к.", "и т.д.", "и т.п.") instead of spelling things out.

### 5. Dependencies are the author's call

Don't add a new package to `package.json` on your own initiative — propose it, say what it replaces or
why nothing already installed does the job, and proceed with the rest of the work regardless. Reaching
for an already-installed dependency needs no ask.

## Conventions

- **Server state lives in React Query, never in `useState`.** Anything fetched from the backend is a
  query/mutation with a key; `useState` is for local UI state only.
- **Styling goes through Tailwind utility classes.** Tailwind 4 is configured in CSS (`@import
  "tailwindcss"` plus `@theme` in `src/index.css`), not in a JS config file. Design tokens are CSS
  custom properties in the `@theme` block — extend that set rather than hardcoding a colour in a
  component.
- **Routes are declared in one place** — `src/app/routes.tsx`, which both the browser router and the
  prerenderer consume. A page component stays presentational and reads from the content index.
- Prefer generic/data-driven components over per-page special cases, in line with the game's
  "engine, not just a game" framing.
- **The radius scale is a scale of roles, not sizes**: window 16 / panel 12 / control 8 / field 6 /
  small 4, ported verbatim from the game's `Docs/Architecture/UI_LAYOUT.md`. A literal `border-radius`
  is a bug unless the element is genuinely off the scale. In the game the surface rung and the radius
  rung are welded together — `bg-bg-1` with `rounded-panel`, `bg-bg-2` with `rounded-control`,
  `bg-bg-3` with `rounded-small` — and that pairing holds here too.
- **A button's focus ring is a recolour of its existing 2px border**, never an added outline. That is
  what keeps a row of buttons from shifting when tabbed through.
- Sizes are ordinary web values, not the game's panel-px. Body text 16px/1.7, article measure
  `max-w-[70ch]`, container `max-w-6xl`. The identity comes from the palette, the radius scale, the
  0.15s transition and the monospace face — not from copying the game's numbers.
- **Mobile is not an afterthought**: the docs sidebar collapses into a disclosure below `lg`, wide
  tables and code blocks scroll inside their own box, and the page itself must never scroll sideways.
- **React Query is deliberately not wired up yet.** All content is build-time static, so there is no
  server state to hold; the rule about server state still stands, and the provider goes in with the
  first real fetch (the GitHub release for `/download`, or the `bv` backend).
- Versioning across the Bullet Hero complex uses a letter prefix: game `gv`, SDK `sv`, site `fv`,
  backend `bv`, each with a classic major.minor.revision. The site's number lives in
  `content/values.yaml` as `version.fv` (docs repo, beside `version.gv`/`version.sv`), is validated by `plugins/i18n.ts` and
  reaches the footer as `SITE_VERSION` from `@/i18n`. `package.json` carries no version.
- Keep the SDK's JSON key names as-is when typing level/save data — those keys are a deliberately
  compact format owned by the SDK repo, not something to rename for readability on this side.

## Content

Before editing `content/`, read [its agent instructions](content/AGENTS.md), including its `Future`
section for preserved project feedback. For reader-facing text, load
`content/.agents/skills/bullet-hero-text-style/SKILL.md`; for translation checks, load
`content/.agents/skills/compare-translations/SKILL.md`. Load the relevant skills explicitly when
working from this frontend root; nested skill discovery depends on the agent and working directory.

`content/<lang>/{docs,notes,tags}/**.md` plus standalone pages like `content/<lang>/download.md`. The
folder is a valid Obsidian vault: open `content/` as the vault root and links resolve the same way
there and on the site.

**`content/` is a git submodule** — [bullet-hero/docs](https://github.com/bullet-hero/docs),
public docs driven by the community. Content edits are committed in that repo. **Every deploy ships
the head of docs `master`, not the pinned commit**: a push there sends `repository_dispatch`
(`docs-updated`) to this repo's `deploy.yml`, which checks out without submodules and runs
`git submodule update --init --remote content` before building. The pointer here only fixes what a
local checkout builds, so an unpushed pointer never breaks CI. Clone with
`git clone --recurse-submodules` (or run `git submodule update --init` afterwards) — without it
`content/` is empty and the build produces a site with no pages.

- Tags are plain `snake_case` codes in frontmatter, never shown raw. **One page per tag**,
  `content/<lang>/tags/<code>.md`: `title` is the localized label, the first paragraph the one-line
  description. Every chip (`TagChip`) shows that label (reader's language → en → humanized code) and
  links to `/tags/<code>` — the tag page plus every doc/note carrying it. `tags` is a scanned
  section but never listed or searched; `[[player]]` links to a tag page like any other file.
- Frontmatter is `title` and `date` (`YYYY-MM-DD`, the day of the page's last update, not its creation —
  any edit moves it), optionally `tags`. Nothing else is read. In docs, `tags` name the audiences a page
  is for and are shown on the page.
- **Docs are ordered by an `N_` name prefix** on every file and folder (`2_editor/4_craft/3_difficulty-curve.md`);
  `index.md` has none and takes its folder's position. The prefix never reaches a URL
  (`/docs/editor/craft/difficulty-curve`, `src/content/prefix.ts`). Wiki-links use the full file name
  (`[[3_difficulty-curve]]`). Notes are not prefixed — they sort by date. The one unprefixed docs
  folder content is the changelog (`docs/5_changelog/gv-1-0-1.md`): unprefixed pages sort after the
  numbered ones, highest version first by the numbers in the name (`docsTree.ts`).
- The docs sidebar nests by folder; a folder is labelled by the `title` of its own `index.md`
  (so it translates), falling back to the humanized folder name.
- `[[wiki-links]]` resolve to a **language-less** path (`/notes/cookie-policy`); the reader's language is
  applied at render time, so one piece of source text works from either translation.
- An alias-less `[[3_difficulty-curve]]` is labelled with the target's **title in the reader's language**
  (`plugins/remark-wiki-titles.ts` flags it, `MdLink` swaps the label); `[[target|text]]` keeps its text.
- `docs/index.md` is a section's landing page and answers at `/docs`, not `/docs/index`; a folder's
  `index.md` answers at that folder.
- Images are Obsidian embeds — `![[placeholder.svg]]` — resolved against `content/assets/`.
- A page with no translation falls back to English **and says so** on the page. The prerender still
  writes it for every language (so `/ru/download` is a real file, not an nginx 404), with
  `rel=canonical` to the English URL and hreflang listing only real translations; the sitemap lists
  only real translations.
- Docs and notes end with "Updated <date>" and an "Edit on GitHub" link to the file in
  bullet-hero/docs. `updated` is the file's last commit in the submodule — one `git log` pass in
  `plugins/content-index.ts`, frontmatter `date` as fallback — and is also the sitemap `lastmod`. The
  Docker build has no git, so CI exports that log to `content-history.txt` first (`deploy.yml`, full
  history via `fetch-depth: 0`); keep the two `git log` invocations identical.
- Unresolved wiki-links are printed as a build warning. That is the dangling-link report; keep it empty.

`plugins/content-index.ts` parses every file with the same plugin chain the renderer uses and emits
`virtual:bh-content` (metadata and the backlink graph, shipped eagerly) and `virtual:bh-search/<lang>/<section>`
(full text, fetched on first focus of a search box). Adding or deleting a file restarts the dev server —
the wiki-link plugin takes its file list when the MDX plugin is constructed.

Game builds are **not** hosted here: every public build is a release of
[bullet-hero/releases](https://github.com/bullet-hero/releases) (which also takes players'
issues about the game; SDK issues go to bullet-hero/sdk). `download.md` links to
`releases/latest/download/<asset>`, so asset names must stay `bullet-hero-windows.exe`,
`bullet-hero-windows.zip`, `bullet-hero-android.apk`.

## Language and addresses

**Addresses carry no language.** `/docs/editor` is the one link for every reader; the language is a
setting — `LangProvider` (`src/i18n/LangProvider.tsx`) holds it above the router, and `LangSwitch`
changes it in place without touching the address. It is remembered in sessionStorage for the tab and
in the `bh_lang` cookie once consent is given.

- **A prefixed address forces a language.** `/ru/docs/editor` stores `ru` and `main.tsx` rewrites the
  address bar to `/docs/editor` before the router starts, so routes never see a prefix and a copied
  link is always bare. Old `/ru/...` links keep working.
- **nginx answers a bare address with no redirect** from `/<lang>/<path>/index.html` — cookie, then
  Accept-Language, then English (`$bh_lang`), with `Vary: Cookie, Accept-Language`. The prefixed file
  is served as is. The 404 shell follows the prefix, else the reader's language (`$bh_404_lang`).
- **The prerender still writes one file per language under `/<lang>/`**: those are the addresses
  search engines index (canonical, hreflang, sitemap), and `x-default` is the bare address.
- Internal links are bare paths (`entry.path`, `/docs`, `tagPath(tag)`); `entry.route` (with the
  prefix) is only an id and the canonical URL, never a link.

## Site strings

The UI strings are **not** in this repo: they live in `content/frontend/<lang>.yaml` (the docs repo),
so a translator adds a whole language without touching closed code. `plugins/i18n.ts` reads them,
validates every language against `en.yaml` (unknown key, changed `{placeholder}` or missing plural
form = error; missing key = warning plus the English string) and serves them as `virtual:bh-i18n`.
`src/i18n/index.ts` compiles `{name}` strings into `(vars) => string` and `one`/`few`/`many`/`other`
maps into `(count) => string` via `Intl.PluralRules` with the file's `meta.locale`.

- **`LANGS` is the list of yaml files**, English first — routes, prerender, sitemap, the content scan
  and the language switch all follow it. Nothing hardcodes `'en' | 'ru'` except `DEFAULT_LANG`.
- **Types are generated**: `scripts/i18n.ts` (first step of `build` / `build:client`, and the plugin in
  dev) writes `src/i18n/dict.generated.ts` (`Lang`, `Dict` from `en.yaml`) and `nginx.langs.conf` (the
  language `map` blocks, copied into the image as `conf.d/00-langs.conf`). Both are gitignored — run
  `node scripts/i18n.ts` after a fresh clone before `tsc -b` in an editor.
- A new UI string = a key in `content/frontend/en.yaml` **and** `ru.yaml` (docs repo) plus the code
  that reads it; the two repos land together.

## Verification

Verification is `pnpm test` + `pnpm lint` + `pnpm build` (the build is the typecheck) — run all three
after a change and report the actual output.

**Do not check the dev server through a browser-automation extension.** A Chrome tab under such an
extension does not execute Vite's dev ESM graph: modules return 200, no error is raised, and the page
stays blank, which looks exactly like a broken build. Use a plain headless Chrome instead
(`--headless=new --dump-dom`), and drive it over the DevTools protocol when a real mobile viewport is
needed — `--window-size` alone still lays the page out at ~800px and merely crops the screenshot.

Everything those cannot answer (does it *look* right, does it *feel* right in a browser) stays with
the author, so **end each task with explicit, concrete steps to check it by hand**: which route to
open, what to click, what confirms success.
