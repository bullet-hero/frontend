import { backlinks, entries } from 'virtual:bh-content'

import { dicts, type Lang } from '@/i18n'
import type { ContentEntry, Section } from './types'

export type { ContentEntry, Heading, Section } from './types'

export { backlinks, entries }

const byRoute = new Map(entries.map((entry) => [entry.route, entry]))

export function entryByRoute(route: string): ContentEntry | undefined {
  return byRoute.get(route)
}

// Every lookup resolves in the same order — the reader's language first, then
// English. That fallback is what lets a partially translated site stay usable
// instead of 404-ing on anything not yet translated.

/** Finds a page, falling back to English when the translation is missing. */
export function findEntry(
  lang: Lang,
  path: string,
): { entry: ContentEntry; isFallback: boolean } | undefined {
  const own = byRoute.get(`/${lang}${path}`)
  if (own) return { entry: own, isFallback: false }

  const english = byRoute.get(`/en${path}`)
  if (english) return { entry: english, isFallback: true }

  return undefined
}

/** Section listing in the reader's language, plus untranslated English pages. */
export function listSection(lang: Lang, section: Section): ContentEntry[] {
  const own = entries.filter((entry) => entry.lang === lang && entry.section === section)
  if (lang === 'en') return own

  const translated = new Set(own.map((entry) => entry.path))
  const untranslated = entries.filter(
    (entry) => entry.lang === 'en' && entry.section === section && !translated.has(entry.path),
  )

  return [...own, ...untranslated]
}

/** True when `path` exists in `lang` itself, not only as an English original. */
export function hasTranslation(lang: Lang, path: string): boolean {
  return byRoute.has(`/${lang}${path}`)
}

export function sortByDate(list: ContentEntry[]): ContentEntry[] {
  return [...list].sort((a, b) => b.date.localeCompare(a.date))
}

/**
 * Titles compare in the page's own locale, never the runtime's default: the
 * prerender (Node) and the reader's browser must agree on the order of Chinese
 * titles, or hydration mismatches.
 */
export function compareTitles(a: ContentEntry, b: ContentEntry): number {
  return a.title.localeCompare(b.title, dicts[a.lang].meta.locale)
}

export function sortByOrder(list: ContentEntry[]): ContentEntry[] {
  return [...list].sort((a, b) => a.order - b.order || compareTitles(a, b))
}

// Tags: the code in frontmatter never changes (`level_author`), everything the
// reader sees comes from `content/<lang>/tags/<code>.md` — its title is the
// label, its body the description. A code without a page still works, labelled
// by its humanized form, so a new tag never breaks the build.

/** Language-less route of a tag's page. */
export function tagPath(tag: string): string {
  return `/tags/${tag}`
}

/** `level_author` -> `Level author`, for a tag that has no page of its own. */
export function humanizeTag(tag: string): string {
  const words = tag.replace(/[_-]+/g, ' ').trim()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

/** A tag's label in the reader's language, then English, then the humanized code. */
export function tagLabel(lang: Lang, tag: string): string {
  return findEntry(lang, tagPath(tag))?.entry.title ?? humanizeTag(tag)
}

/** Every tag code either carried by a page or described by a tag page. */
export function allTags(): string[] {
  const codes = new Set<string>()
  for (const entry of entries) {
    if (entry.section === 'tags') codes.add(entry.slug)
    else for (const tag of entry.tags) codes.add(tag)
  }
  return [...codes].sort()
}

/** Docs and notes carrying `tag`, in the reader's language with English fallback. */
export function listTagged(lang: Lang, tag: string): { docs: ContentEntry[]; notes: ContentEntry[] } {
  const carries = (entry: ContentEntry) => entry.tags.includes(tag)
  return {
    docs: sortByTree(listSection(lang, 'docs').filter(carries)),
    notes: sortByDate(listSection(lang, 'notes').filter(carries)),
  }
}

/** Flat docs list in sidebar order: a folder's index before its pages, prefixes numeric. */
function sortByTree(list: ContentEntry[]): ContentEntry[] {
  const key = (entry: ContentEntry) => entry.slug.replace(/(^|\/)index$/, '')
  return [...list].sort((a, b) => key(a).localeCompare(key(b), 'en', { numeric: true }))
}

/** Public source of a page, open for anyone to propose an edit. */
export function editUrl(entry: ContentEntry): string {
  return `https://github.com/bullet-hero/docs/edit/master/${entry.relPath}`
}
