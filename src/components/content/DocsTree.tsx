import { useSyncExternalStore } from 'react'
import { NavLink, useLocation } from 'react-router'

import { Icon } from '@/components/ui/Icon'
import { listSection, sortByOrder, type ContentEntry } from '@/content'
import { splitPrefix } from '@/content/prefix'
import { useT } from '@/i18n/useT'
import { cn } from '@/lib/cn'
import { localePath } from '@/lib/paths'

type TreeFolder = {
  /** Folder name on disk, prefix included: `4_craft`. */
  key: string
  /** Language-less route of the folder: `/docs/editor/craft`. */
  path: string
  order: number
  /** The folder's own `index.md`: its title labels the folder, so the label translates. */
  index?: ContentEntry
  pages: ContentEntry[]
  folders: TreeFolder[]
}

type TreeItem = { kind: 'page'; entry: ContentEntry } | { kind: 'folder'; folder: TreeFolder }

function humanize(segment: string): string {
  return segment.replace(/[-_]/g, ' ').replace(/^./, (char) => char.toUpperCase())
}

function folderLabel(folder: TreeFolder): string {
  return folder.index?.title ?? humanize(splitPrefix(folder.key).name)
}

// The tree mirrors the folder layout under content/<lang>/docs, so the author
// arranges the sidebar by moving and renaming files rather than by editing a
// nav config. Position comes from the `N_` prefix on every file and folder;
// title breaks ties.

/** Nests docs entries by their on-disk folders. */
function buildTree(entries: ContentEntry[]): TreeFolder {
  const root: TreeFolder = { key: '', path: '/docs', order: 0, pages: [], folders: [] }

  for (const entry of entries) {
    const segments = entry.slug.split('/')
    const file = segments.pop()
    let folder = root

    for (const segment of segments) {
      let child = folder.folders.find((candidate) => candidate.key === segment)
      if (!child) {
        child = {
          key: segment,
          path: `${folder.path}/${splitPrefix(segment).name}`,
          order: splitPrefix(segment).order,
          pages: [],
          folders: [],
        }
        folder.folders.push(child)
      }
      folder = child
    }

    if (file === 'index' && folder !== root) folder.index = entry
    else folder.pages.push(entry)
  }

  return root
}

function itemsOf(folder: TreeFolder): TreeItem[] {
  const items: (TreeItem & { order: number; title: string })[] = [
    ...folder.pages.map((entry) => ({
      kind: 'page' as const,
      entry,
      order: entry.order,
      title: entry.title,
    })),
    ...folder.folders.map((child) => ({
      kind: 'folder' as const,
      folder: child,
      order: child.order,
      title: folderLabel(child),
    })),
  ]
  return items.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title))
}

const linkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'block rounded-small px-3 py-1.5 text-sm transition-colors focus-visible:outline-none',
    isActive
      ? 'bg-bg-checked text-fg-3'
      : 'text-fg-1 hover:bg-bg-hovered hover:text-fg-2 focus-visible:bg-bg-hovered',
  )

function TreeLink({ entry }: { entry: ContentEntry }) {
  return (
    <NavLink to={localePath(entry.lang, entry.path)} end className={linkClass}>
      {entry.title}
    </NavLink>
  )
}

function TreeItems({ folder, depth }: { folder: TreeFolder; depth: number }) {
  return itemsOf(folder).map((item) =>
    item.kind === 'page' ? (
      <TreeLink key={item.entry.route} entry={item.entry} />
    ) : (
      <TreeFolderNode key={item.folder.key} folder={item.folder} depth={depth} />
    ),
  )
}

// A folder starts closed unless the reader is inside it, so the sidebar of a
// deep section stays a short list of headings and still opens onto the page
// being read. A folder the reader opens by hand is remembered for the tab's
// session (sessionStorage), otherwise the next navigation would re-render
// `open` from the route and snap it shut. The server snapshot is empty, so the
// prerendered HTML and the hydrating render agree; remembered folders open on
// the render right after.

const PINNED_KEY = 'bh-docs-open'
const NO_PINS: ReadonlySet<string> = new Set()
const pinListeners = new Set<() => void>()
let pins: ReadonlySet<string> | undefined

function readPins(): ReadonlySet<string> {
  if (pins) return pins
  try {
    const raw: unknown = JSON.parse(sessionStorage.getItem(PINNED_KEY) ?? '[]')
    pins = new Set(Array.isArray(raw) ? raw.filter((item) => typeof item === 'string') : [])
  } catch {
    pins = new Set()
  }
  return pins
}

function setPinned(path: string, pinned: boolean) {
  const next = new Set(readPins())
  if (pinned) next.add(path)
  else next.delete(path)
  pins = next
  try {
    sessionStorage.setItem(PINNED_KEY, JSON.stringify([...next]))
  } catch {
    // Storage blocked: the pin still holds until the page is closed.
  }
  for (const listener of pinListeners) listener()
}

function subscribePins(listener: () => void) {
  pinListeners.add(listener)
  return () => pinListeners.delete(listener)
}

function TreeFolderNode({ folder, depth }: { folder: TreeFolder; depth: number }) {
  const { lang } = useT()
  const { pathname } = useLocation()
  const pinned = useSyncExternalStore(subscribePins, readPins, () => NO_PINS).has(folder.path)
  const base = localePath(lang, folder.path)
  const inside = pathname === base || pathname.startsWith(`${base}/`)
  const open = inside || pinned
  const label = folderLabel(folder)

  return (
    <details
      open={open}
      // `toggle` also fires when React itself flips `open`; only a state that
      // disagrees with the rendered prop came from the reader.
      onToggle={(event) => {
        const now = event.currentTarget.open
        if (now !== open) setPinned(folder.path, now)
      }}
      className="group/folder"
    >
      <summary
        className={cn(
          'flex cursor-pointer list-none items-center gap-1 rounded-small px-1 py-1 text-sm transition-colors hover:bg-bg-hovered',
          depth === 0 ? 'font-bold text-fg-3' : 'text-fg-2',
        )}
      >
        <Icon
          name="chevron-right"
          className="size-4 transition-transform group-open/folder:rotate-90"
        />
        {folder.index ? (
          <NavLink
            to={localePath(folder.index.lang, folder.index.path)}
            end
            className={({ isActive }) => cn('flex-1', isActive && 'text-accent')}
          >
            {label}
          </NavLink>
        ) : (
          <span className="flex-1">{label}</span>
        )}
      </summary>
      <div className="ml-3 space-y-0.5 border-l border-bg-3 pl-2">
        <TreeItems folder={folder} depth={depth + 1} />
      </div>
    </details>
  )
}

function TreeBody() {
  const { lang } = useT()
  const root = buildTree(sortByOrder(listSection(lang, 'docs')))

  return (
    <div className="space-y-1">
      <TreeItems folder={root} depth={0} />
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
