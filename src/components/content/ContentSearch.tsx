import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type RefObject,
} from 'react'
import { Link, useNavigate } from 'react-router'

import { SearchField } from '@/components/ui/Field'
import { Chip } from '@/components/ui/Text'
import { listSection, type Section } from '@/content'
import { search, type SearchCorpus, type SearchHit } from '@/content/search'
import { useT } from '@/i18n/useT'
import type { Lang } from '@/i18n'
import { cn } from '@/lib/cn'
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

function hitHref(lang: Lang, hit: SearchHit): string {
  const page = localePath(lang, hit.entry.path)
  return hit.heading ? `${page}#${hit.heading.id}` : page
}

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)
}

// Every mounted docs search listens, but only the one actually on screen takes
// the shortcut: the sidebar renders the search twice (phone disclosure and
// desktop column) and CSS hides one of them. On a phone the disclosure may be
// closed, so the shortcut opens it first.

/** Focuses `input` on `/` or Ctrl/Cmd+K when the reader is not typing elsewhere. */
function useSearchHotkey(input: RefObject<HTMLInputElement | null>, enabled: boolean) {
  useEffect(() => {
    if (!enabled) return

    function onKeyDown(event: globalThis.KeyboardEvent) {
      const slash = event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey
      const combo = event.key.toLowerCase() === 'k' && (event.ctrlKey || event.metaKey)
      if (!(slash || combo) || event.defaultPrevented || isTyping(event.target)) return

      const field = input.current
      if (!field) return
      const disclosure = field.closest('details')
      const shown = disclosure && !disclosure.open ? disclosure : field
      if (!shown.checkVisibility()) return

      event.preventDefault()
      if (disclosure && !disclosure.open) disclosure.open = true
      field.focus()
      field.select()
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [input, enabled])
}

type ContentSearchProps = {
  section: Section
  label: string
  /** Take the `/` and Ctrl/Cmd+K shortcuts. */
  hotkey?: boolean
  /** Show results in a floating panel under the field instead of inline below it. */
  popup?: boolean
}

export function ContentSearch({ section, label, hotkey = false, popup = false }: ContentSearchProps) {
  const { lang, t } = useT()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [loaded, setLoaded] = useState<{ key: string; corpus: SearchCorpus }>({
    key: '',
    corpus: [],
  })
  const [cursor, setCursor] = useState(-1)
  const [open, setOpen] = useState(true)
  const requested = useRef('')
  const input = useRef<HTMLInputElement>(null)
  const listId = useId()

  useSearchHotkey(input, hotkey)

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
  // Inline results stay on the page; only the popup closes on blur and Escape.
  const shown = active && (open || !popup)
  const expanded = shown && hits.length > 0
  const current = expanded && cursor >= 0 && cursor < hits.length ? cursor : -1
  const optionId = (index: number) => `${listId}-${index}`

  function change(value: string) {
    setQuery(value)
    setCursor(-1)
    setOpen(true)
  }

  function close() {
    setOpen(false)
    setCursor(-1)
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (hits.length === 0) return
      event.preventDefault()
      setOpen(true)
      const step = event.key === 'ArrowDown' ? 1 : -1
      setCursor((current < 0 ? (step > 0 ? -1 : hits.length) : current) + step)
      return
    }
    if (event.key === 'Enter') {
      const hit = hits[current] ?? (expanded ? hits[0] : undefined)
      if (!hit) return
      event.preventDefault()
      close()
      input.current?.blur()
      void navigate(hitHref(lang, hit))
      return
    }
    if (event.key === 'Escape') {
      // First Escape closes the list, the second clears the field.
      event.preventDefault()
      if (popup && expanded) close()
      else change('')
    }
  }

  const results = shown ? (
    hits.length === 0 ? (
      <p className={cn('text-sm text-fg-1', popup && 'px-3 py-2')}>{t.search.empty}</p>
    ) : (
      <>
        <p className={cn('text-sm text-fg-1', popup && 'px-3 pt-2')}>
          {t.search.results(hits.length)}
        </p>
        <ul
          id={listId}
          role="listbox"
          aria-label={label}
          className={cn('space-y-1', popup && 'p-2')}
        >
          {hits.map((hit, index) => (
            <li
              key={hit.entry.route}
              id={optionId(index)}
              role="option"
              aria-selected={index === current}
            >
              <Link
                to={hitHref(lang, hit)}
                tabIndex={-1}
                onClick={close}
                onMouseEnter={() => setCursor(index)}
                className={cn(
                  'block rounded-small px-3 py-2 transition-colors hover:bg-bg-hovered focus-visible:outline-none',
                  index === current ? 'bg-bg-hovered' : 'bg-bg-3',
                )}
              >
                <span className="flex flex-wrap items-baseline gap-2">
                  <span className="text-fg-2">{hit.entry.title}</span>
                  {hit.entry.lang !== lang ? (
                    <Chip className="uppercase">{hit.entry.lang}</Chip>
                  ) : null}
                </span>
                {hit.heading ? (
                  <span className="mt-0.5 block truncate-line text-sm text-link">
                    <span aria-hidden="true">› </span>
                    {hit.heading.text}
                  </span>
                ) : null}
                {hit.snippet ? (
                  <span className="mt-1 block line-clamp-2 text-sm break-words text-fg-1">
                    {hit.snippet}
                  </span>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      </>
    )
  ) : null

  return (
    <div
      className={cn(popup ? 'relative' : 'space-y-3')}
      onBlur={(event) => {
        // Focus moving into the results (a click on a link) keeps them open.
        if (!event.currentTarget.contains(event.relatedTarget)) close()
      }}
    >
      <SearchField
        ref={input}
        role="combobox"
        aria-label={label}
        aria-expanded={expanded}
        aria-controls={expanded ? listId : undefined}
        aria-autocomplete="list"
        aria-activedescendant={current >= 0 ? optionId(current) : undefined}
        aria-keyshortcuts={hotkey ? '/ Control+K Meta+K' : undefined}
        placeholder={hotkey ? t.docsNav.searchPlaceholder : t.search.placeholder}
        value={query}
        onFocus={() => {
          loadCorpus()
          setOpen(true)
        }}
        onKeyDown={onKeyDown}
        onChange={(event) => change(event.target.value)}
        onClear={() => {
          change('')
          input.current?.focus()
        }}
      />

      {popup ? (
        shown ? (
          <div className="absolute top-full left-0 z-20 mt-2 max-h-[min(28rem,calc(100dvh-8rem))] w-[min(28rem,calc(100vw-2rem))] overflow-y-auto rounded-panel border-2 border-bg-3 bg-bg-1 shadow-lg [scrollbar-width:thin]">
            {results}
          </div>
        ) : null
      ) : (
        results
      )}
    </div>
  )
}
