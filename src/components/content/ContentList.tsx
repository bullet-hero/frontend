import { Link } from 'react-router'

import { Chip } from '@/components/ui/Text'
import type { ContentEntry } from '@/content'
import { useT } from '@/i18n/useT'
import { localePath } from '@/lib/paths'

function EntryCard({ entry, showDate }: { entry: ContentEntry; showDate: boolean }) {
  const { lang } = useT()
  const untranslated = entry.lang !== lang

  return (
    <li>
      <Link
        to={localePath(lang, entry.path)}
        className="block rounded-control bg-bg-2 p-4 transition-colors hover:bg-bg-hovered focus-visible:bg-bg-hovered focus-visible:outline-none"
      >
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="font-bold text-fg-3">{entry.title}</span>
          {showDate && entry.date ? (
            <time dateTime={entry.date} className="text-sm text-fg-1">
              {entry.date}
            </time>
          ) : null}
          {untranslated ? <Chip className="uppercase">{entry.lang}</Chip> : null}
        </div>
        {entry.excerpt ? <p className="mt-2 line-clamp-2 text-sm">{entry.excerpt}</p> : null}
        {entry.tags.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-1">
            {entry.tags.map((tag) => (
              <Chip key={tag}>#{tag}</Chip>
            ))}
          </div>
        ) : null}
      </Link>
    </li>
  )
}

type ContentListProps = {
  entries: ContentEntry[]
  /** Notes are dated; documentation pages are ordered, so their dates are noise. */
  showDate?: boolean
  emptyText: string
}

/** Generic listing used by both sections — they differ only by props. */
export function ContentList({ entries, showDate = false, emptyText }: ContentListProps) {
  if (entries.length === 0) return <p className="text-fg-1">{emptyText}</p>

  return (
    <ul className="space-y-gutter">
      {entries.map((entry) => (
        <EntryCard key={entry.route} entry={entry} showDate={showDate} />
      ))}
    </ul>
  )
}
