import type { Lang } from '../i18n/dict.generated.ts'

export type { Lang }
export type Section = 'docs' | 'notes'
/**
 * `page` is a standalone file such as `download.md`, outside any section.
 * `tags` holds one page per tag code — its localized label and description —
 * and is never listed or searched like a section.
 */
export type EntrySection = Section | 'tags' | 'page'

export type Heading = { depth: number; text: string; id: string }

// This type is the contract between the build-time indexer and the runtime.
// It lives here, on the runtime side, and the Vite plugin imports it — the
// other direction would drag mdast's types into the app's program.

/** One markdown file, as the content index describes it. */
export type ContentEntry = {
  /** Path relative to `content/`: `en/notes/cookie-policy.md`. */
  relPath: string
  /** Specifier for `import.meta.glob`: `/content/en/notes/cookie-policy.md`. */
  importPath: string
  lang: Lang
  section: EntrySection
  /** Path inside the section as on disk, prefixes included: `1_game/1_installation`. */
  slug: string
  /** Language-less route: `/notes/cookie-policy`. */
  path: string
  /** Canonical route: `/en/notes/cookie-policy`. */
  route: string
  title: string
  /** `YYYY-MM-DD`, set when the file is created and editable afterwards. */
  date: string
  /** `YYYY-MM-DD` of the file's last commit in the content repo; `date` when unknown. */
  updated: string
  tags: string[]
  /** Docs position from the `N_` name prefix (a folder's index takes the folder's). */
  order: number
  headings: Heading[]
  excerpt: string
  words: number
  /** Language-less paths this entry links to. */
  outgoing: string[]
}

export type ContentIndexData = {
  entries: ContentEntry[]
  /** Canonical route -> routes of the pages linking to it. */
  backlinks: Record<string, string[]>
}
