import type { ContentEntry } from './types'

export type SearchCorpus = { route: string; text: string }[]

export type SearchHit = {
  entry: ContentEntry
  score: number
  /** Text around the first body match, or the excerpt when the title matched. */
  snippet: string
}

export function fold(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
}

function snippetAround(text: string, query: string): string {
  const at = text.indexOf(query)
  if (at < 0) return ''

  const start = Math.max(0, at - 60)
  const end = Math.min(text.length, at + query.length + 60)
  return `${start > 0 ? '…' : ''}${text.slice(start, end).trim()}${end < text.length ? '…' : ''}`
}

// Scoring, highest first: an exact title, a title prefix, a title substring, a
// heading, a tag, then the body. A few dozen pages do not justify an index
// library — this is a linear pass over data that is already in memory.

/** Ranks entries against a query. `corpus` is optional until the body is loaded. */
export function search(entries: ContentEntry[], corpus: SearchCorpus, query: string): SearchHit[] {
  const needle = fold(query.trim())
  if (needle.length === 0) return []

  const bodyByRoute = new Map(corpus.map((item) => [item.route, item.text]))
  const hits: SearchHit[] = []

  for (const entry of entries) {
    const title = fold(entry.title)
    let score = 0

    if (title === needle) score = 100
    else if (title.startsWith(needle)) score = 60
    else if (title.includes(needle)) score = 40
    else if (entry.headings.some((heading) => fold(heading.text).includes(needle))) score = 25
    else if (entry.tags.some((tag) => fold(tag) === needle)) score = 20

    let snippet = entry.excerpt

    if (score === 0) {
      const body = bodyByRoute.get(entry.route)
      if (body && body.includes(needle)) {
        score = 10
        snippet = snippetAround(body, needle)
      }
    }

    if (score > 0) hits.push({ entry, score, snippet })
  }

  return hits.sort((a, b) => b.score - a.score || b.entry.date.localeCompare(a.entry.date))
}
