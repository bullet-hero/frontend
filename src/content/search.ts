import { compareTitles } from './index'
import type { ContentEntry, Heading } from './types'

export type SearchCorpus = { route: string; text: string }[]

export type SearchHit = {
  entry: ContentEntry
  score: number
  /** Text around the first body match, or the excerpt when the title matched. */
  snippet: string
  /**
   * The section the hit points into: a heading that matched, or the heading
   * above the first body match. Absent when the page as a whole is the hit.
   */
  heading?: Heading
}

export function fold(value: string): string {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
}

/** Splits a query into folded, whitespace-separated tokens. */
export function tokenize(query: string): string[] {
  return fold(query).split(/\s+/).filter(Boolean)
}

// The corpus text is only lowercased at build time, while queries are folded
// (`й` -> `и`, `é` -> `e`). Folding the body here keeps the two comparable, and
// the index map lets a snippet be cut from the original text so the reader sees
// the real letters rather than their folded forms.

/** A body folded for matching, plus the original index of every folded character. */
type FoldedBody = { text: string; folded: string; toOriginal: number[] }

const foldedBodies = new WeakMap<SearchCorpus, Map<string, FoldedBody>>()

function foldBody(text: string): FoldedBody {
  let folded = ''
  const toOriginal: number[] = []
  let index = 0
  for (const char of text) {
    const piece = fold(char)
    folded += piece
    for (let i = 0; i < piece.length; i++) toOriginal.push(index)
    index += char.length
  }
  toOriginal.push(text.length)
  return { text, folded, toOriginal }
}

function bodiesOf(corpus: SearchCorpus): Map<string, FoldedBody> {
  let bodies = foldedBodies.get(corpus)
  if (!bodies) {
    bodies = new Map(corpus.map((item) => [item.route, foldBody(item.text)]))
    foldedBodies.set(corpus, bodies)
  }
  return bodies
}

function snippetAround(body: FoldedBody, at: number, length: number): string {
  const from = body.toOriginal[at] ?? 0
  const to = body.toOriginal[at + length] ?? body.text.length
  const start = Math.max(0, from - 60)
  const end = Math.min(body.text.length, to + 60)
  return `${start > 0 ? '…' : ''}${body.text.slice(start, end).trim()}${end < body.text.length ? '…' : ''}`
}

/**
 * The heading whose section holds folded body offset `at`. The corpus keeps
 * heading text inline, so headings are located in order, each after the last.
 */
function sectionAt(body: FoldedBody, headings: Heading[], at: number): Heading | undefined {
  let found: Heading | undefined
  let from = 0
  for (const heading of headings) {
    const where = body.folded.indexOf(fold(heading.text), from)
    if (where < 0) continue
    if (where > at) break
    if (heading.depth > 1) found = heading
    from = where + 1
  }
  return found
}

function titleScore(title: string, token: string): number {
  if (title === token) return 100
  if (title.startsWith(token) || title.includes(` ${token}`)) return 60
  if (title.includes(token)) return 40
  return 0
}

// Every token must match somewhere — title, a heading, a tag or the body — so
// adding a word narrows the result, as readers expect. Each token scores by the
// best field it hit: title, then heading, then tag, then body. A few dozen pages
// do not justify an index library — this is a linear pass over data that is
// already in memory.

/** Ranks entries against a query. `corpus` is optional until the body is loaded. */
export function search(entries: ContentEntry[], corpus: SearchCorpus, query: string): SearchHit[] {
  const tokens = tokenize(query)
  if (tokens.length === 0) return []

  const bodies = bodiesOf(corpus)
  const hits: SearchHit[] = []

  for (const entry of entries) {
    const title = fold(entry.title)
    const headings = entry.headings.filter((heading) => heading.depth > 1)
    const headingTexts = headings.map((heading) => fold(heading.text))
    const tags = entry.tags.map(fold)
    const body = bodies.get(entry.route)

    let score = 0
    let bodyAt = -1
    let bodyLength = 0
    const headingHits = new Array<number>(headings.length).fill(0)
    let titleCoversAll = true

    for (const token of tokens) {
      const inTitle = titleScore(title, token)
      if (inTitle === 0) titleCoversAll = false

      let inHeading = 0
      headingTexts.forEach((text, i) => {
        if (text.includes(token)) {
          headingHits[i] = (headingHits[i] ?? 0) + 1
          inHeading = 25
        }
      })

      const inTag = tags.some((tag) => tag === token) ? 20 : tags.some((tag) => tag.includes(token)) ? 15 : 0

      let inBody = 0
      if (body) {
        const at = body.folded.indexOf(token)
        if (at >= 0) {
          inBody = 10
          if (bodyAt < 0) {
            bodyAt = at
            bodyLength = token.length
          }
        }
      }

      const best = Math.max(inTitle, inHeading, inTag, inBody)
      if (best === 0) {
        score = 0
        break
      }
      score += best
    }

    if (score === 0) continue
    if (tokens.length > 1 && title === tokens.join(' ')) score += 100

    // A heading earns the deep link when the title alone does not explain
    // the hit; the one matching the most tokens wins, the first on a tie.
    let heading: Heading | undefined
    if (!titleCoversAll) {
      let bestCount = 0
      headingHits.forEach((count, i) => {
        if (count > bestCount) {
          bestCount = count
          heading = headings[i]
        }
      })
      if (!heading && body && bodyAt >= 0) heading = sectionAt(body, entry.headings, bodyAt)
    }

    const snippet =
      !titleCoversAll && body && bodyAt >= 0 ? snippetAround(body, bodyAt, bodyLength) : entry.excerpt

    hits.push({ entry, score, snippet, heading })
  }

  return hits.sort(
    (a, b) =>
      b.score - a.score ||
      b.entry.date.localeCompare(a.entry.date) ||
      compareTitles(a.entry, b.entry),
  )
}
