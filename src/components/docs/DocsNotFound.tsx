import { Link } from 'react-router'

import { ContentSearch } from '@/components/content/ContentSearch'
import { SectionHeading } from '@/components/ui/Text'
import type { ContentEntry } from '@/content'
import { docsTree } from '@/content/docsTree'
import { stripPrefixes } from '@/content/prefix'
import { tokenize } from '@/content/search'
import type { Lang } from '@/i18n'
import { useT } from '@/i18n/useT'
import { localePath } from '@/lib/paths'

function words(value: string): string[] {
  return tokenize(value.replace(/[/_\-.]+/g, ' '))
}

function related(a: string, b: string): boolean {
  if (a === b) return true
  return Math.min(a.length, b.length) >= 3 && (a.startsWith(b) || b.startsWith(a))
}

/** Up to five docs pages whose path or title shares the most words with `slug`. */
function closestPages(lang: Lang, slug: string): ContentEntry[] {
  const wanted = [...new Set(words(stripPrefixes(slug)))]
  if (wanted.length === 0) return []

  return docsTree(lang)
    .flat.map((entry) => {
      const have = [
        ...new Set([...words(entry.path.replace(/^\/docs/, '')), ...words(entry.title)]),
      ]
      const shared = wanted.filter((word) => have.some((other) => related(word, other))).length
      return { entry, score: shared / (wanted.length + have.length - shared) }
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((item) => item.entry)
}

/** The docs 404: sits in the content column, with search and the nearest pages. */
export function DocsNotFound({ slug }: { slug: string }) {
  const { lang, t } = useT()
  const pages = closestPages(lang, slug)

  return (
    <section className="max-w-[70ch] space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-fg-3">{t.docsNav.notFoundTitle}</h1>
        <p>{t.docsNav.notFoundText}</p>
      </div>

      <ContentSearch section="docs" label={t.docs.search} />

      {pages.length > 0 ? (
        <div className="space-y-3">
          <SectionHeading className="text-xl">{t.docsNav.suggestions}</SectionHeading>
          <ul className="space-y-1">
            {pages.map((entry) => (
              <li key={entry.route}>
                <Link
                  to={localePath(lang, entry.path)}
                  className="block rounded-small bg-bg-3 px-3 py-2 text-fg-2 transition-colors hover:bg-bg-hovered focus-visible:bg-bg-hovered focus-visible:outline-none"
                >
                  {entry.title}
                  <span className="block truncate-line text-sm text-fg-1">{entry.path}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <Link
        to={localePath(lang, '/docs')}
        className="inline-block text-link transition-colors hover:underline"
      >
        {t.docsNav.home}
      </Link>
    </section>
  )
}
