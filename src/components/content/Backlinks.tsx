import { Link } from 'react-router'

import { SectionHeading } from '@/components/ui/Text'
import { backlinks, entryByRoute, hasTranslation } from '@/content'
import { useT } from '@/i18n/useT'
import { localePath } from '@/lib/paths'

// Computed at build time by inverting the wiki-link graph, so this costs one
// object lookup at render — no crawling of other pages in the browser.

/** "Linked from" list for a note. Documentation is a tree, so it has none. */
export function Backlinks({ route }: { route: string }) {
  const { lang, t } = useT()
  // The graph is language-less, so a Russian note linking to a page that only
  // exists in English lands in that English page's backlinks. Showing it to an
  // English reader would be noise, so an entry is kept only when it is in the
  // reader's language, or is the English original of something untranslated.
  const incoming = (backlinks[route] ?? [])
    .map((from) => entryByRoute(from))
    .filter((entry) => entry !== undefined)
    .filter((entry) => entry.lang === lang || (entry.lang === 'en' && !hasTranslation(lang, entry.path)))

  if (incoming.length === 0) return null

  return (
    <section className="mt-12 space-y-3">
      <SectionHeading className="text-xl">{t.notes.backlinks}</SectionHeading>
      <ul className="space-y-1">
        {incoming.map((entry) => {
          return (
            <li key={entry.route}>
              <Link
                to={localePath(lang, entry.path)}
                className="block rounded-small bg-bg-3 px-3 py-2 text-sm transition-colors hover:bg-bg-hovered hover:text-fg-2 focus-visible:bg-bg-hovered focus-visible:outline-none"
              >
                {entry.title}
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
