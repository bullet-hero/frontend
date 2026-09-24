import { Link } from 'react-router'

import { Chip } from '@/components/ui/Text'
import type { ContentEntry } from '@/content'
import { useT } from '@/i18n/useT'
import { localePath } from '@/lib/paths'
import { TagChip } from './TagChip'

// The card is not one big link: its tag chips are links of their own,
// and an anchor inside an anchor is invalid HTML. The title link is stretched
// over the whole card with an `after:` overlay instead, and the chip row sits
// above that overlay — so the card still clicks anywhere, and each chip still
// goes to its tag.

function EntryCard({ entry, showDate }: { entry: ContentEntry; showDate: boolean }) {
  const { lang } = useT()
  const untranslated = entry.lang !== lang

  return (
    <li className="relative rounded-control bg-bg-2 p-4 transition-colors hover:bg-bg-hovered has-focus-visible:bg-bg-hovered">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <Link
          to={localePath(lang, entry.path)}
          className="font-bold text-fg-3 after:absolute after:inset-0 after:rounded-control focus-visible:outline-none"
        >
          {entry.title}
        </Link>
        {showDate && entry.date ? (
          <time dateTime={entry.date} className="text-sm text-fg-1">
            {entry.date}
          </time>
        ) : null}
        {untranslated ? <Chip className="uppercase">{entry.lang}</Chip> : null}
      </div>
      {entry.excerpt ? <p className="mt-2 line-clamp-2 text-sm">{entry.excerpt}</p> : null}
      {entry.tags.length > 0 ? (
        <div className="pointer-events-none relative mt-3 flex flex-wrap gap-1">
          {entry.tags.map((tag) => (
            <TagChip key={tag} tag={tag} className="pointer-events-auto" />
          ))}
        </div>
      ) : null}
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
