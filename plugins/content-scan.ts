import { existsSync, readdirSync, statSync } from 'node:fs'
import { join, posix, relative, sep } from 'node:path'

import { splitPrefix, stripPrefixes } from '../src/content/prefix.ts'
import { scanLangs } from './i18n.ts'

export const CONTENT_DIR = 'content'
/** `tags` is a section on disk but not a listing: one file per tag code
    (`tags/level_author.md`) holds the tag's localized label and description. */
export const SECTIONS = ['docs', 'notes', 'tags'] as const

/** A language code; the set comes from the strings files in `content/frontend/` (see `scanLangs`). */
export type ScanLang = string
export type ScanSection = (typeof SECTIONS)[number] | 'page'

export type ScannedFile = {
  /** Path relative to `content/`, posix separators: `en/notes/cookie-policy.md`. */
  relPath: string
  /** Absolute path on disk. */
  absPath: string
  /** Import specifier for `import.meta.glob`: `/content/en/notes/cookie-policy.md`. */
  importPath: string
  lang: ScanLang
  section: ScanSection
  /** Path inside the section as on disk: `cookie-policy`, `1_game/1_installation`. */
  slug: string
  /** Language-less route: `/notes/cookie-policy`, `/docs/game/installation`. The
      language prefix is added at render time so one wiki-link target works
      from either translation. */
  path: string
  /** Canonical route including the language: `/en/notes/cookie-policy`. */
  route: string
  /** Docs position from the `N_` name prefix; everything else sorts last. */
  order: number
}

function walk(dir: string, match: (name: string) => boolean, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) walk(full, match, out)
    else if (match(entry)) out.push(full)
  }
  return out
}

/** Everything under `content/assets/`, addressed the same way in Obsidian and here. */
export function scanAssets(root: string): { relPath: string; absPath: string; url: string }[] {
  const base = join(root, CONTENT_DIR, 'assets')
  if (!existsSync(base)) return []

  return walk(base, (name) => !name.endsWith('.md')).map((absPath) => {
    const relPath = relative(join(root, CONTENT_DIR), absPath).split(sep).join(posix.sep)
    return { relPath, absPath, url: `/${CONTENT_DIR}/${relPath}` }
  })
}

function isSection(value: string): value is (typeof SECTIONS)[number] {
  return (SECTIONS as readonly string[]).includes(value)
}

// One scan, two consumers: vite.config.ts needs it before the MDX plugin is
// constructed (the wiki-link plugin takes its file list up front), and the
// content-index plugin needs it on every rebuild. Keeping the walk here is what
// stops the two from disagreeing about what the content tree contains.

/** Walks `content/` and classifies every markdown file found. */
export function scanContent(root: string): ScannedFile[] {
  const base = join(root, CONTENT_DIR)
  const files: ScannedFile[] = []
  const langs = new Set(scanLangs(root))

  for (const absPath of walk(base, (name) => name.endsWith('.md'))) {
    const relPath = relative(base, absPath).split(sep).join(posix.sep)
    const parts = relPath.replace(/\.md$/, '').split('/')
    const [lang, ...rest] = parts
    if (!lang || !langs.has(lang) || rest.length === 0) continue

    const section: ScanSection = isSection(rest[0] ?? '') ? (rest[0] as ScanSection) : 'page'
    const slug = section === 'page' ? rest.join('/') : rest.slice(1).join('/')
    if (!slug) continue

    // `docs/index.md` is the section's own landing page, not a page called
    // "index": it answers at /docs, the same way a folder's index.md answers at
    // that folder. Obsidian treats it the same way. A folder's index takes the
    // folder's position, and the docs landing itself sorts before even a `0_` page.
    const segments = slug.split('/')
    const own = segments.at(-1) === 'index' ? segments.at(-2) : segments.at(-1)
    const order = section === 'docs' ? (own ? splitPrefix(own).order : -1) : Number.MAX_SAFE_INTEGER

    // Only docs are ordered by prefix; notes sort by date and keep their names.
    const routed = section === 'docs' ? stripPrefixes(slug) : slug
    const trimmed = routed.replace(/(^|\/)index$/, '')
    const path =
      section === 'page'
        ? `/${trimmed || slug}`
        : trimmed
          ? `/${section}/${trimmed}`
          : `/${section}`

    files.push({
      relPath,
      absPath,
      importPath: `/${CONTENT_DIR}/${relPath}`,
      lang,
      section,
      slug,
      path,
      route: `/${lang}${path}`,
      order,
    })
  }

  // Two files whose names differ only by prefix (`1_intro`, `2_intro`) would
  // share one URL and one would silently vanish — say so instead.
  const seen = new Map<string, string>()
  for (const file of files) {
    const other = seen.get(file.route)
    if (other) console.warn(`[content] ${file.relPath} and ${other} both answer at ${file.route}`)
    seen.set(file.route, file.relPath)
  }

  return files.sort((a, b) => a.relPath.localeCompare(b.relPath))
}

// Both sides of this map are deliberate: the key is the real file, the value is
// the LANGUAGE-LESS route. `[[cookie-policy]]` matches en/notes/cookie-policy.md
// and ru/notes/cookie-policy.md equally, and since both resolve to the same
// `/notes/cookie-policy`, it does not matter which one the shortest-path rule
// picks — the renderer prefixes the reader's language either way.

/** File list and permalink map for `@flowershow/remark-wiki-link`. */
export function wikiLinkConfig(files: ScannedFile[], assets: { relPath: string; url: string }[]) {
  const permalinks: Record<string, string> = {}
  for (const file of files) permalinks[file.relPath] = file.path

  // Assets join the same map so an Obsidian embed — `![[placeholder.svg]]` —
  // resolves in the vault and on the site from one piece of source text. Their
  // permalink keeps the real on-disk path, which Vite serves directly in dev
  // and the content-index plugin emits verbatim in a build.
  for (const asset of assets) permalinks[asset.relPath] = asset.url

  return {
    format: 'shortestPossible' as const,
    files: [...files.map((file) => file.relPath), ...assets.map((asset) => asset.relPath)],
    permalinks,
    className: 'wikilink',
    newClassName: 'wikilink-missing',
  }
}
