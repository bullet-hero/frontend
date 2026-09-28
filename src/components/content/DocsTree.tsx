import { Fragment, useEffect, useRef, useSyncExternalStore } from 'react'
import { NavLink, useLocation } from 'react-router'

import { Icon } from '@/components/ui/Icon'
import type { ContentEntry } from '@/content'
import {
  docsEntryAt,
  docsTree,
  folderLabel,
  itemsOf,
  orderOf,
  SIDEBAR_BREAK,
  type TreeFolder,
} from '@/content/docsTree'
import { useT } from '@/i18n/useT'
import { cn } from '@/lib/cn'
import { ContentSearch } from './ContentSearch'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'block rounded-small px-3 py-1.5 text-sm transition-colors focus-visible:outline-none',
    isActive
      ? 'bg-bg-checked text-fg-3'
      : 'text-fg-1 hover:bg-bg-hovered hover:text-fg-2 focus-visible:bg-bg-hovered',
  )

function TreeLink({ entry }: { entry: ContentEntry }) {
  return (
    <NavLink to={entry.path} end className={linkClass}>
      {entry.title}
    </NavLink>
  )
}

function TreeItems({ folder, depth }: { folder: TreeFolder; depth: number }) {
  const items = itemsOf(folder)
  const breakAt = depth === 0 ? items.findIndex((item) => orderOf(item) >= SIDEBAR_BREAK) : -1

  return items.map((item, index) => (
    <Fragment key={item.kind === 'page' ? item.entry.route : item.folder.key}>
      {index === breakAt && index > 0 && <hr className="my-2 border-bg-3" />}
      {item.kind === 'page' ? (
        <TreeLink entry={item.entry} />
      ) : (
        <TreeFolderNode folder={item.folder} depth={depth} />
      )}
    </Fragment>
  ))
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
  const { pathname } = useLocation()
  const pinned = useSyncExternalStore(subscribePins, readPins, () => NO_PINS).has(folder.path)
  const base = folder.path
  const inside = pathname === base || pathname.startsWith(`${base}/`)
  const open = inside || pinned
  const label = folderLabel(folder)
  const current = folder.index?.path === pathname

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
          'flex cursor-pointer list-none items-center gap-1 rounded-small px-1 py-1 text-sm transition-colors',
          depth === 0 ? 'font-bold text-fg-3' : 'text-fg-2',
          current ? 'bg-bg-checked text-fg-3' : 'hover:bg-bg-hovered',
        )}
      >
        <Icon
          name="chevron-right"
          className="size-4 transition-transform group-open/folder:rotate-90"
        />
        {folder.index ? (
          <NavLink to={folder.index.path} end className="flex-1">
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

  return (
    <div className="space-y-1">
      <TreeItems folder={docsTree(lang).root} depth={0} />
    </div>
  )
}

/**
 * Scrolls the nav's active link into its visible band after every navigation.
 * Element.scrollIntoView would also scroll every scrollable ancestor — the
 * page included — so the offset is applied to the nav box alone.
 */
function useActiveLinkInView(pathname: string) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const nav = ref.current
    const link = nav?.querySelector<HTMLElement>('[aria-current="page"]')
    if (!nav || !link) return

    const box = nav.getBoundingClientRect()
    const item = link.getBoundingClientRect()
    const pad = 8
    if (item.top < box.top) nav.scrollBy({ top: item.top - box.top - pad })
    else if (item.bottom > box.bottom) nav.scrollBy({ top: item.bottom - box.bottom + pad })
  }, [pathname])

  return ref
}

/** Strips the language segment and any trailing slash: `/en/docs/a/` -> `/docs/a`. */
function docsPathOf(pathname: string): string {
  return `/${pathname.split('/').filter(Boolean).slice(1).join('/')}`
}

// Two renderings of one tree. On a phone the sidebar would push the article
// below the fold, so it collapses into a disclosure that closes itself on
// navigation; from `lg` up it is a sticky column whose tree scrolls on its own
// when it is taller than the viewport. The search sits above the scrolling part
// in both, so its results popup is never clipped by the nav's overflow box.

/** Documentation navigation: a sticky column on desktop, a disclosure on phones. */
export function DocsTree() {
  const { lang, t } = useT()
  const { pathname } = useLocation()
  const navRef = useActiveLinkInView(pathname)
  const current = docsEntryAt(lang, docsPathOf(pathname))

  return (
    <>
      <details
        key={pathname}
        className="group rounded-control bg-bg-2 lg:hidden"
        aria-label={t.docs.title}
      >
        <summary className="flex h-10 cursor-pointer list-none items-center gap-2 rounded-control bg-bg-3 px-3 text-fg-2 transition-colors hover:bg-bg-hovered focus-visible:bg-bg-hovered focus-visible:outline-none">
          <Icon
            name="chevron-right"
            className="shrink-0 transition-transform group-open:rotate-90"
          />
          <span className="truncate-line">{current?.title ?? t.docs.title}</span>
        </summary>
        <div className="space-y-3 p-2">
          <ContentSearch section="docs" label={t.docs.search} hotkey />
          <nav aria-label={t.docs.title}>
            <TreeBody />
          </nav>
        </div>
      </details>

      <div className="hidden lg:sticky lg:top-8 lg:flex lg:max-h-[calc(100dvh-4rem)] lg:w-64 lg:shrink-0 lg:flex-col lg:gap-3 lg:self-start">
        <ContentSearch section="docs" label={t.docs.search} hotkey popup />
        <nav
          ref={navRef}
          aria-label={t.docs.title}
          className="min-h-0 flex-1 overflow-y-auto pr-1 [scrollbar-width:thin]"
        >
          <TreeBody />
        </nav>
      </div>
    </>
  )
}
