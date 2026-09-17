import { NavLink, useLocation } from 'react-router'

import { Icon } from '@/components/ui/Icon'
import { listSection, sortByOrder, type ContentEntry } from '@/content'
import { useT } from '@/i18n/useT'
import { cn } from '@/lib/cn'
import { localePath } from '@/lib/paths'

type TreeGroup = {
  /** First path segment, e.g. `getting-started`. */
  key: string
  label: string
  pages: ContentEntry[]
}

function humanize(segment: string): string {
  return segment.replace(/[-_]/g, ' ').replace(/^./, (char) => char.toUpperCase())
}

// The tree mirrors the folder layout under content/<lang>/docs, so the author
// arranges the sidebar by moving files rather than by editing a nav config.
// `order` in frontmatter breaks ties inside a folder; title is the fallback.

/** Groups docs entries by their first path segment. */
function buildTree(entries: ContentEntry[]): { root: ContentEntry[]; groups: TreeGroup[] } {
  const root: ContentEntry[] = []
  const grouped = new Map<string, ContentEntry[]>()

  for (const entry of entries) {
    const [head, ...rest] = entry.slug.split('/')
    if (rest.length === 0 || !head) root.push(entry)
    else grouped.set(head, [...(grouped.get(head) ?? []), entry])
  }

  const groups = [...grouped.entries()]
    .map(([key, pages]) => ({ key, label: humanize(key), pages: sortByOrder(pages) }))
    .sort((a, b) => (a.pages[0]?.order ?? 0) - (b.pages[0]?.order ?? 0))

  return { root: sortByOrder(root), groups }
}

function TreeLink({ entry }: { entry: ContentEntry }) {
  return (
    <NavLink
      to={localePath(entry.lang, entry.path)}
      className={({ isActive }) =>
        cn(
          'block rounded-small px-3 py-1.5 text-sm transition-colors focus-visible:outline-none',
          isActive
            ? 'bg-bg-checked text-fg-3'
            : 'text-fg-1 hover:bg-bg-hovered hover:text-fg-2 focus-visible:bg-bg-hovered',
        )
      }
    >
      {entry.title}
    </NavLink>
  )
}

function TreeBody() {
  const { lang } = useT()
  const { root, groups } = buildTree(listSection(lang, 'docs'))

  return (
    <div className="space-y-4">
      {root.length > 0 ? (
        <div className="space-y-0.5">
          {root.map((entry) => (
            <TreeLink key={entry.route} entry={entry} />
          ))}
        </div>
      ) : null}

      {groups.map((group) => (
        <div key={group.key} className="space-y-0.5">
          <p className="px-3 py-1 text-sm font-bold text-fg-3">{group.label}</p>
          <div className="space-y-0.5 border-l border-bg-3 pl-2">
            {group.pages.map((entry) => (
              <TreeLink key={entry.route} entry={entry} />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

// Two renderings of one tree. On a phone the sidebar would push the article
// below the fold, so it collapses into a disclosure that closes itself on
// navigation; from `lg` up it is a plain sticky column.

/** Documentation navigation: a sticky column on desktop, a disclosure on phones. */
export function DocsTree() {
  const { t } = useT()
  const { pathname } = useLocation()

  return (
    <>
      <details
        key={pathname}
        className="group rounded-control bg-bg-2 lg:hidden"
        aria-label={t.docs.title}
      >
        <summary className="flex h-10 cursor-pointer list-none items-center gap-2 rounded-control bg-bg-3 px-3 text-fg-2 transition-colors hover:bg-bg-hovered focus-visible:bg-bg-hovered focus-visible:outline-none">
          <Icon name="chevron-right" className="transition-transform group-open:rotate-90" />
          {t.docs.title}
        </summary>
        <nav className="p-2">
          <TreeBody />
        </nav>
      </details>

      <nav
        aria-label={t.docs.title}
        className="hidden lg:sticky lg:top-8 lg:block lg:w-64 lg:shrink-0 lg:self-start"
      >
        <TreeBody />
      </nav>
    </>
  )
}
