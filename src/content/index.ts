import { backlinks, entries } from 'virtual:bh-content'

import type { Lang } from '@/i18n'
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

export function sortByOrder(list: ContentEntry[]): ContentEntry[] {
  return [...list].sort((a, b) => a.order - b.order || a.title.localeCompare(b.title))
}
