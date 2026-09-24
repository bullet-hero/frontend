import { Link } from 'react-router'

import { Icon } from '@/components/ui/Icon'
import type { ContentEntry } from '@/content'
import { docsNeighbours } from '@/content/docsTree'
import { useT } from '@/i18n/useT'
import { cn } from '@/lib/cn'
import { localePath } from '@/lib/paths'

function PagerLink({ entry, direction }: { entry: ContentEntry; direction: 'prev' | 'next' }) {
  const { lang, t } = useT()
  const next = direction === 'next'

  return (
    <Link
      to={localePath(lang, entry.path)}
      rel={direction}
      className={cn(
        'flex flex-col gap-1 rounded-control border-2 border-bg-2 bg-bg-2 px-4 py-3 transition-colors hover:border-btn-bg-hovered hover:bg-bg-hovered focus-visible:border-btn-bg-focused focus-visible:outline-none',
        next && 'items-end text-right sm:col-start-2',
      )}
    >
      <span className="flex items-center gap-1 text-sm text-fg-1">
        {next ? null : <Icon name="chevron-left" className="size-4" />}
        {next ? t.docsNav.next : t.docsNav.prev}
        {next ? <Icon name="chevron-right" className="size-4" /> : null}
      </span>
      <span className="break-words text-fg-2">{entry.title}</span>
    </Link>
  )
}

/** Previous / next page in exactly the sidebar's order. */
export function DocsPager({ entry }: { entry: ContentEntry }) {
  const { lang, t } = useT()
  const { prev, next } = docsNeighbours(lang, entry.path)
  if (!prev && !next) return null

  return (
    <nav
      aria-label={t.docsNav.pager}
      className="mt-12 grid max-w-[70ch] gap-gutter border-t-2 border-bg-3 pt-6 sm:grid-cols-2"
    >
      {prev ? <PagerLink entry={prev} direction="prev" /> : null}
      {next ? <PagerLink entry={next} direction="next" /> : null}
    </nav>
  )
}
