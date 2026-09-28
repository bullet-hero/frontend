import type { Lang } from '@/i18n'
import { listSection, sortByOrder } from './index'
import { splitPrefix } from './prefix'
import type { ContentEntry } from './types'

export type TreeFolder = {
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

export type TreeItem = { kind: 'page'; entry: ContentEntry } | { kind: 'folder'; folder: TreeFolder }

function humanize(segment: string): string {
  return segment.replace(/[-_]/g, ' ').replace(/^./, (char) => char.toUpperCase())
}

export function folderLabel(folder: TreeFolder): string {
  return folder.index?.title ?? humanize(splitPrefix(folder.key).name)
}

// The tree mirrors the folder layout under content/<lang>/docs, so the author
// arranges the sidebar by moving and renaming files rather than by editing a
// nav config. Position comes from the `N_` prefix on every file and folder;
// the on-disk name breaks ties, never the title — titles are translated, and a
// tie broken by them would order the same folder differently per language.
//
// The sidebar, the prev/next pager and the breadcrumbs all read this one
// module, so the order a reader sees in the sidebar is the order the pager
// walks — they cannot disagree.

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

/** Language-independent comparison of on-disk names. */
function compareNames(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}

// Every docs page carries an `N_` prefix except versioned ones - the changelog's
// `gv-1-0-1.md`. Those sort after the numbered siblings, newest first, by the
// numbers in the name rather than as text, so `gv-1-0-10` lands above `gv-1-0-9`
// and a new version never needs a file renamed.

/** Highest version first: `gv-1-1-0` > `gv-1-0-10` > `gv-1-0-9`. */
function compareVersions(a: string, b: string): number {
  return b.localeCompare(a, 'en', { numeric: true })
}

const UNPREFIXED = Number.MAX_SAFE_INTEGER

/**
 * Root position where the product's sections end and the pages about the project
 * begin (`5_faq`, `6_community`, `7_changelog`): the sidebar draws a rule above it.
 */
export const SIDEBAR_BREAK = 5

/** Position of a tree item, as its `N_` prefix gives it. */
export function orderOf(item: TreeItem): number {
  return item.kind === 'page' ? item.entry.order : item.folder.order
}

/** A folder's direct children in sidebar order. */
export function itemsOf(folder: TreeFolder): TreeItem[] {
  const items: (TreeItem & { order: number; name: string })[] = [
    ...folder.pages.map((entry) => ({
      kind: 'page' as const,
      entry,
      order: entry.order,
      name: entry.slug.split('/').at(-1) ?? entry.slug,
    })),
    ...folder.folders.map((child) => ({
      kind: 'folder' as const,
      folder: child,
      order: child.order,
      name: child.key,
    })),
  ]
  return items.sort(
    (a, b) =>
      a.order - b.order ||
      (a.order === UNPREFIXED ? compareVersions(a.name, b.name) : compareNames(a.name, b.name)),
  )
}

/** Every page in reading order: a folder's index first, then its children. */
function flatten(folder: TreeFolder, out: ContentEntry[] = []): ContentEntry[] {
  if (folder.index) out.push(folder.index)
  for (const item of itemsOf(folder)) {
    if (item.kind === 'page') out.push(item.entry)
    else flatten(item.folder, out)
  }
  return out
}

export type DocsTreeData = {
  root: TreeFolder
  /** All pages in sidebar order — what the pager walks. */
  flat: ContentEntry[]
}

const cache = new Map<Lang, DocsTreeData>()

/** The docs tree for a language. Content is build-time static, so it is built once. */
export function docsTree(lang: Lang): DocsTreeData {
  const cached = cache.get(lang)
  if (cached) return cached

  const root = buildTree(sortByOrder(listSection(lang, 'docs')))
  const tree = { root, flat: flatten(root) }
  cache.set(lang, tree)
  return tree
}

/** Previous and next page around `path` in sidebar order. */
export function docsNeighbours(
  lang: Lang,
  path: string,
): { prev?: ContentEntry; next?: ContentEntry } {
  const { flat } = docsTree(lang)
  const at = flat.findIndex((entry) => entry.path === path)
  if (at < 0) return {}
  return { prev: flat[at - 1], next: flat[at + 1] }
}

/** The folders enclosing a page, outermost first. A folder's own index is not its own ancestor. */
export function docsAncestors(lang: Lang, entry: ContentEntry): TreeFolder[] {
  const segments = entry.slug.split('/')
  segments.pop()

  const chain: TreeFolder[] = []
  let folder = docsTree(lang).root
  for (const segment of segments) {
    const child = folder.folders.find((candidate) => candidate.key === segment)
    if (!child) break
    chain.push(child)
    folder = child
  }

  // `editor/index.md` is the folder `editor` itself: the crumb for it is the
  // current page, not an ancestor.
  if (chain.at(-1)?.index?.path === entry.path) chain.pop()
  return chain
}

/** The page at a language-less path, if it is part of the docs tree. */
export function docsEntryAt(lang: Lang, path: string): ContentEntry | undefined {
  return docsTree(lang).flat.find((entry) => entry.path === path)
}
