# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

Frontend of the companion website for **Bullet Hero** — a rhythm / bullet-hell hybrid game (the Unity
client lives in a separate repository). The site is planned in the style of *osu!* / *Geometry Dash*:
level browsing and sharing, player profiles, leaderboards, community.

Keep the game's framing in mind: Bullet Hero is built as a **universal engine for the genre**, not as
a single game, and its level/save data model is open-sourced at
[bullet-hero-sdk](https://github.com/vertoker/bullet-hero-sdk). The site consumes that same data
model — prefer generic, data-driven components over per-page special cases.

**Current state: the repository is still the unmodified Vite React template** (`src/App.tsx` is the
starter page). Dependencies for the real stack are installed but not yet wired up: Tailwind's Vite
plugin is not in `vite.config.ts`, and there is no router or query client in `src/main.tsx`. Adding
those is expected work, not an accident to preserve.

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

## Commands

```bash
pnpm install          # install dependencies
pnpm dev              # dev server with HMR
pnpm build            # tsc -b (typecheck) then vite build -> dist/
pnpm lint             # eslint .
pnpm preview          # serve the built dist/
pnpm clean            # remove dist/ and node_modules/.tmp
```

There is no test runner installed yet. If tests are needed, ask before adding one — the choice of
framework is the author's.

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
`Co-Authored-By:`, no "Generated with Claude Code". The author is the sole author of every commit in
this repo.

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
  custom properties on `:root` — extend that set rather than hardcoding a colour in a component.
  `src/App.css` is template leftover and should disappear with the template page.
- **Routes are declared in one place**, not scattered per-feature; a page component stays presentational
  and gets its data from a query hook.
- Prefer generic/data-driven components over per-page special cases, in line with the game's
  "engine, not just a game" framing.
- Keep the SDK's JSON key names as-is when typing level/save data — those keys are a deliberately
  compact format owned by the SDK repo, not something to rename for readability on this side.

## Verification

There is no test suite, so verification is `pnpm lint` + `pnpm build` (the build is the typecheck) —
run both after a change and report the actual output. Everything they can't answer (does it *look*
right, does it *feel* right in a browser) stays with the author, so **end each task with explicit,
concrete steps to check it by hand**: which route to open, what to click, what confirms success.
