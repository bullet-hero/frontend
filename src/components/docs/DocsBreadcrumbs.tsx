import { Link } from 'react-router'

import { Icon } from '@/components/ui/Icon'
import type { ContentEntry } from '@/content'
import { docsAncestors, folderLabel } from '@/content/docsTree'
import { useT } from '@/i18n/useT'
import { localePath } from '@/lib/paths'

const crumbLink =
  'rounded-small transition-colors hover:text-fg-2 hover:underline focus-visible:text-fg-2 focus-visible:underline focus-visible:outline-none'

function Separator() {
  return <Icon name="chevron-right" className="size-3.5 shrink-0 text-fg-1" />
}

/** Docs > enclosing folders > this page. Nothing on the docs landing itself. */
export function DocsBreadcrumbs({ entry }: { entry: ContentEntry }) {
  const { lang, t } = useT()
  if (entry.path === '/docs') return null

  const folders = docsAncestors(lang, entry)

  return (
    <nav aria-label={t.docsNav.breadcrumbs} className="mb-4 text-sm">
      <ol className="flex flex-wrap items-center gap-1 text-fg-1">
        <li>
          <Link to={localePath(lang, '/docs')} className={crumbLink}>
            {t.docs.title}
          </Link>
        </li>
        {folders.map((folder) => (
          <li key={folder.path} className="flex min-w-0 items-center gap-1">
            <Separator />
            {folder.index ? (
              <Link to={localePath(lang, folder.index.path)} className={crumbLink}>
                {folderLabel(folder)}
              </Link>
            ) : (
              <span>{folderLabel(folder)}</span>
            )}
          </li>
        ))}
        <li className="flex min-w-0 items-center gap-1">
          <Separator />
          <span aria-current="page" className="break-words text-fg-2">
            {entry.title}
          </span>
        </li>
      </ol>
    </nav>
  )
}
