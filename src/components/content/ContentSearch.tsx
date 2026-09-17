import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'

import { SearchField } from '@/components/ui/Field'
import { Chip } from '@/components/ui/Text'
import { listSection, type Section } from '@/content'
import { search, type SearchCorpus } from '@/content/search'
import { useT } from '@/i18n/useT'
import type { Lang } from '@/i18n'
import { localePath } from '@/lib/paths'

// The full-text corpus is a separate chunk per language and section, fetched on
// first focus. Two consequences, both wanted: the initial page never pays for
// text it may not search, and the two searches cannot leak into each other —
// they load different modules, so the docs corpus is not even present on /notes.
//
// Spelled out rather than globbed: import.meta.glob only matches real paths,
// and these are virtual modules the content-index plugin serves.
const corpora: Record<string, () => Promise<{ corpus: SearchCorpus }>> = {
  'en/docs': () => import('virtual:bh-search/en/docs'),
  'en/notes': () => import('virtual:bh-search/en/notes'),
  'ru/docs': () => import('virtual:bh-search/ru/docs'),
  'ru/notes': () => import('virtual:bh-search/ru/notes'),
}

function corpusKey(lang: Lang, section: Section): string {
  return `${lang}/${section}`
}

export function ContentSearch({ section, label }: { section: Section; label: string }) {
  const { lang, t } = useT()
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [loaded, setLoaded] = useState<{ key: string; corpus: SearchCorpus }>({
    key: '',
    corpus: [],
  })
  const requested = useRef('')

  const entries = useMemo(() => listSection(lang, section), [lang, section])

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query), 120)
    return () => clearTimeout(timer)
  }, [query])

  // The loaded corpus is keyed by language and section rather than cleared from
  // an effect on every switch: a stale key simply reads as "no corpus yet"
  // during render, which costs nothing and avoids a cascading re-render.
  const key = corpusKey(lang, section)

  function loadCorpus() {
    if (requested.current === key) return
    requested.current = key

    const loader = corpora[key]
    if (loader) void loader().then((mod) => setLoaded({ key, corpus: mod.corpus }))
  }

  const hits = useMemo(() => {
    const corpus = loaded.key === key ? loaded.corpus : []
    return search(entries, corpus, debounced)
  }, [entries, loaded, key, debounced])
  const active = debounced.trim().length > 0

  return (
    <div className="space-y-3">
      <SearchField
        aria-label={label}
        placeholder={t.search.placeholder}
        value={query}
        onFocus={loadCorpus}
        onChange={(event) => setQuery(event.target.value)}
        onClear={() => setQuery('')}
      />

      {active ? (
        hits.length === 0 ? (
          <p className="text-sm text-fg-1">{t.search.empty}</p>
        ) : (
          <>
            <p className="text-sm text-fg-1">{t.search.results(hits.length)}</p>
            <ul className="space-y-1">
              {hits.map((hit) => (
                <li key={hit.entry.route}>
                  <Link
                    to={localePath(lang, hit.entry.path)}
                    className="block rounded-small bg-bg-3 px-3 py-2 transition-colors hover:bg-bg-hovered focus-visible:bg-bg-hovered focus-visible:outline-none"
                  >
                    <span className="flex flex-wrap items-baseline gap-2">
                      <span className="text-fg-2">{hit.entry.title}</span>
                      {hit.entry.lang !== lang ? (
                        <Chip className="uppercase">{hit.entry.lang}</Chip>
                      ) : null}
                    </span>
                    {hit.snippet ? (
                      <span className="mt-1 block line-clamp-2 text-sm text-fg-1">
                        {hit.snippet}
                      </span>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )
      ) : null}
    </div>
  )
}
