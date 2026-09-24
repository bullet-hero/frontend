import { Link } from 'react-router'

import { tagLabel, tagPath } from '@/content'
import { useT } from '@/i18n/useT'
import { cn } from '@/lib/cn'
import { localePath } from '@/lib/paths'

/** A tag as the reader sees it: its localized label, linking to the tag's page. */
export function TagChip({ tag, className }: { tag: string; className?: string }) {
  const { lang } = useT()

  return (
    <Link
      to={localePath(lang, tagPath(tag))}
      className={cn(
        'rounded-small bg-bg-3 px-2 py-0.5 text-sm text-fg-2 transition-colors hover:bg-btn-bg-hovered hover:text-fg-3 focus-visible:bg-btn-bg-hovered focus-visible:text-fg-3 focus-visible:outline-none',
        className,
      )}
    >
      {tagLabel(lang, tag)}
    </Link>
  )
}
