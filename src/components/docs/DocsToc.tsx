import { useEffect, useRef, useState } from 'react'

import { Icon } from '@/components/ui/Icon'
import type { Heading } from '@/content'
import { useT } from '@/i18n/useT'
import { cn } from '@/lib/cn'

/** The headings a table of contents lists: `##` and `###`. The `#` is the page title. */
function tocHeadings(headings: Heading[]): Heading[] {
  return headings.filter((heading) => heading.depth === 2 || heading.depth === 3)
}

// The body renders behind Suspense, so the headings may not be in the DOM yet
// when this runs; a MutationObserver waits for the first of them. The observer
// only signals that some heading crossed the top 30% band of the viewport — the
// active one is then read from positions, the last heading above that line,
// which stays right however many headings crossed in one frame.

/** Id of the section being read, following scroll. */
function useScrollSpy(ids: string[]): string | undefined {
  const [active, setActive] = useState<string>()
  const key = ids.join('\n')

  useEffect(() => {
    const list = key ? key.split('\n') : []
    if (list.length === 0) return

    let observer: IntersectionObserver | undefined
    let watcher: MutationObserver | undefined

    const update = () => {
      const line = window.innerHeight * 0.3
      let current = list[0]
      for (const id of list) {
        const element = document.getElementById(id)
        if (!element) continue
        if (element.getBoundingClientRect().top > line) break
        current = id
      }
      setActive(current)
    }

    const attach = () => {
      const elements = list
        .map((id) => document.getElementById(id))
        .filter((element) => element !== null)
      if (elements.length === 0) return false
      observer = new IntersectionObserver(update, { rootMargin: '0px 0px -70% 0px' })
      for (const element of elements) observer.observe(element)
      return true
    }

    if (!attach()) {
      watcher = new MutationObserver(() => {
        if (attach()) watcher?.disconnect()
      })
      watcher.observe(document.getElementById('content') ?? document.body, {
        childList: true,
        subtree: true,
      })
    }

    return () => {
      observer?.disconnect()
      watcher?.disconnect()
    }
  }, [key])

  return active
}

function TocList({ headings, active }: { headings: Heading[]; active?: string }) {
  return (
    <ul className="space-y-0.5 text-sm">
      {headings.map((heading) => (
        <li key={heading.id}>
          <a
            href={`#${heading.id}`}
            aria-current={heading.id === active ? 'location' : undefined}
            className={cn(
              'block rounded-small border-l-2 py-1 pr-2 break-words transition-colors focus-visible:bg-bg-hovered focus-visible:outline-none',
              heading.depth === 3 ? 'pl-6' : 'pl-3',
              heading.id === active
                ? 'border-accent text-fg-3'
                : 'border-transparent text-fg-1 hover:text-fg-2',
            )}
          >
            {heading.text}
          </a>
        </li>
      ))}
    </ul>
  )
}

/** Sticky right-hand table of contents from `xl` up, with scroll-spy. */
export function DocsTocRail({ headings }: { headings: Heading[] }) {
  const { t } = useT()
  const items = tocHeadings(headings)
  const active = useScrollSpy(items.map((heading) => heading.id))

  if (items.length < 2) return null

  return (
    <nav
      aria-label={t.docs.onThisPage}
      className="sticky top-8 hidden max-h-[calc(100dvh-4rem)] w-52 shrink-0 self-start overflow-y-auto [scrollbar-width:thin] xl:block"
    >
      <p className="mb-2 px-3 text-sm font-bold text-fg-2">{t.docs.onThisPage}</p>
      <TocList headings={items} active={active} />
    </nav>
  )
}

/** Collapsible table of contents above the article, below `xl`. */
export function DocsTocDisclosure({ headings }: { headings: Heading[] }) {
  const { t } = useT()
  const ref = useRef<HTMLDetailsElement>(null)
  const items = tocHeadings(headings)

  if (items.length < 2) return null

  return (
    <details ref={ref} className="group mb-6 rounded-control bg-bg-2 xl:hidden">
      <summary className="flex h-10 cursor-pointer list-none items-center gap-2 rounded-control bg-bg-3 px-3 text-sm text-fg-2 transition-colors hover:bg-bg-hovered focus-visible:bg-bg-hovered focus-visible:outline-none">
        <Icon name="chevron-right" className="shrink-0 transition-transform group-open:rotate-90" />
        {t.docs.onThisPage}
      </summary>
      <nav
        aria-label={t.docs.onThisPage}
        className="p-2"
        onClick={(event) => {
          // A jump closes the list, so it does not sit over the section just opened.
          if (event.target instanceof Element && event.target.closest('a') && ref.current)
            ref.current.open = false
        }}
      >
        <TocList headings={items} />
      </nav>
    </details>
  )
}
