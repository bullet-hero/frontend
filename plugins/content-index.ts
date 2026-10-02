import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Root } from 'mdast'
import GithubSlugger from 'github-slugger'
import remarkFrontmatter from 'remark-frontmatter'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import { unified } from 'unified'
import { visit } from 'unist-util-visit'
import type { Plugin } from 'vite'
import wikiLink from '@flowershow/remark-wiki-link'
import { parse as parseYaml } from 'yaml'

import type { ContentEntry, ContentIndexData, Heading } from '../src/content/types.ts'
import { scanAssets, scanContent, wikiLinkConfig, type ScannedFile } from './content-scan.ts'
import { scanLangs } from './i18n.ts'
import { remarkWikiAnchors } from './remark-wiki-anchors.ts'
import { loadValueSource, substitute } from './values.ts'

export type { ContentEntry, Heading }

export const CONTENT_MODULE = 'virtual:bh-content'
const SEARCH_PREFIX = 'virtual:bh-search/'

type Frontmatter = {
  title?: unknown
  date?: unknown
  tags?: unknown
}

function createProcessor(files: ScannedFile[], assetList: ReturnType<typeof scanAssets>) {
  return unified()
    .use(remarkParse)
    .use(remarkFrontmatter)
    .use(remarkGfm)
    .use(wikiLink, wikiLinkConfig(files, assetList))
    .use(remarkWikiAnchors)
}

type MarkdownProcessor = ReturnType<typeof createProcessor>

function readFrontmatter(raw: string): { data: Frontmatter; body: string } {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(raw)
  if (!match) return { data: {}, body: raw }

  const parsed: unknown = parseYaml(match[1] ?? '')
  const data = parsed && typeof parsed === 'object' ? (parsed as Frontmatter) : {}
  return { data, body: raw.slice(match[0].length) }
}

function nodeText(node: unknown): string {
  if (!node || typeof node !== 'object') return ''
  const candidate = node as { value?: unknown; children?: unknown[] }
  if (typeof candidate.value === 'string') return candidate.value
  if (Array.isArray(candidate.children)) return candidate.children.map(nodeText).join('')
  return ''
}

function toStringArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === 'string')
  if (typeof value === 'string') return [value]
  return []
}

// `updated` comes from the content repo's history, read in ONE `git log` for
// the whole tree rather than one spawn per file — a per-file spawn costs a
// process for each of the hundreds of pages on every rebuild. The newest commit
// comes first, so the first date seen for a path is its last change.
//
// The Docker build has neither git nor `.git` (both are kept out of the image),
// so CI writes the very same log to HISTORY_FILE before `docker build`, and
// that file is read instead. Without either, a page's `updated` is its `date`.

/** Must match the `git log` invocation in `.github/workflows/deploy.yml`. */
export const HISTORY_FILE = 'content-history.txt'
const HISTORY_ARGS = [
  '-c',
  'core.quotepath=false',
  'log',
  '--format=date:%cs',
  '--name-only',
  '--no-renames',
]

/** Parses `git log --format=date:%cs --name-only` into path -> newest date. */
function parseHistory(log: string): Map<string, string> {
  const dates = new Map<string, string>()
  let current = ''
  for (const line of log.split(/\r?\n/)) {
    const header = /^date:(\d{4}-\d{2}-\d{2})$/.exec(line)
    if (header) current = header[1] ?? ''
    else if (line && current && !dates.has(line)) dates.set(line, current)
  }
  return dates
}

/** Last-commit date per content file, from git or from CI's exported log. */
function readHistory(root: string): Map<string, string> {
  const contentDir = join(root, 'content')
  try {
    const shallow = execFileSync(
      'git',
      ['-C', contentDir, 'rev-parse', '--is-shallow-repository'],
      {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      },
    ).trim()
    // A shallow clone dates every file to its one commit, which is worse than
    // the frontmatter date, so it is refused rather than trusted.
    if (shallow === 'true') {
      console.warn('[content] content/ is a shallow clone; `updated` falls back to `date`')
      return new Map()
    }
    return parseHistory(
      execFileSync('git', ['-C', contentDir, ...HISTORY_ARGS], {
        encoding: 'utf8',
        maxBuffer: 64 * 1024 * 1024,
        stdio: ['ignore', 'pipe', 'ignore'],
      }),
    )
  } catch {
    const exported = join(root, HISTORY_FILE)
    return existsSync(exported) ? parseHistory(readFileSync(exported, 'utf8')) : new Map()
  }
}

function plainText(raw: string): string {
  return raw
    .replace(/^---[\s\S]*?---/, '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#*`_~>[\]()|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Scans `content/`, parses every markdown file with the same plugin chain the
 * renderer uses, and serves the result as two virtual modules.
 */
export function contentIndex(): Plugin {
  let root = process.cwd()
  let cache: ContentIndexData | null = null
  let assets: ReturnType<typeof scanAssets> = []
  let fileList = ''
  let isBuild = false

  /** A page's source with its `{{v:...}}` / `{{ui:...}}` placeholders filled in, as the renderer sees it. */
  function readPage(relPath: string, lang: string): string {
    const raw = readFileSync(join(root, 'content', relPath), 'utf8')
    return substitute(raw, `content/${relPath}`, lang, loadValueSource(root, scanLangs(root)))
  }

  // Anchors must be byte-identical to the ones rehype-slug writes on the
  // rendered headings, so the index computes them with the very same slugger
  // rather than with a lookalike regex.
  function toEntry(
    file: ScannedFile,
    processor: MarkdownProcessor,
    history: Map<string, string>,
  ): ContentEntry {
    const raw = readPage(file.relPath, file.lang)
    const { data, body } = readFrontmatter(raw)
    const tree = processor.runSync(processor.parse(raw)) as Root

    const slugger = new GithubSlugger()
    const headings: Heading[] = []
    const outgoing = new Set<string>()
    const paragraphs: string[] = []

    visit(tree, (node) => {
      if (node.type === 'heading') {
        const text = nodeText(node)
        headings.push({ depth: node.depth, text, id: slugger.slug(text) })
      } else if (node.type === 'paragraph') {
        paragraphs.push(nodeText(node))
      } else if (node.type === 'wikiLink') {
        const path = node.data?.path
        // An embed resolves to an asset URL, not to a page — not a link.
        // A link into a section is a link to its page; the anchor is not part of the route.
        if (typeof path === 'string' && !path.startsWith('/content/'))
          outgoing.add(path.replace(/#.*$/, ''))
      }
    })

    const title =
      typeof data.title === 'string' && data.title.length > 0
        ? data.title
        : (headings.find((heading) => heading.depth === 1)?.text ?? file.slug)

    const date = typeof data.date === 'string' ? data.date : String(data.date ?? '')

    return {
      relPath: file.relPath,
      importPath: file.importPath,
      // scanContent keeps only languages with a strings file - the set `Lang` is generated from.
      lang: file.lang as ContentEntry['lang'],
      section: file.section,
      slug: file.slug,
      path: file.path,
      route: file.route,
      title,
      date,
      updated: history.get(file.relPath) ?? date,
      tags: toStringArray(data.tags),
      order: file.order,
      headings,
      excerpt: (paragraphs.find((text) => text.trim().length > 0) ?? '').slice(0, 200),
      words: body.split(/\s+/).filter(Boolean).length,
      outgoing: [...outgoing],
    }
  }

  function build(): ContentIndexData {
    const files = scanContent(root)
    assets = scanAssets(root)

    const processor = createProcessor(files, assets)

    const history = readHistory(root)
    const entries = files.map((file) => toEntry(file, processor, history))

    // Invert the link graph. Targets are language-less, so a link lands on the
    // sibling in the reader's own language when one exists and falls back to
    // English when it does not — the same rule the page renderer follows.
    const byRoute = new Map(entries.map((entry) => [entry.route, entry]))
    const backlinks: Record<string, string[]> = {}
    const broken: string[] = []

    for (const entry of entries) {
      for (const target of entry.outgoing) {
        const sameLang = `/${entry.lang}${target}`
        const english = `/en${target}`
        const resolved = byRoute.has(sameLang) ? sameLang : byRoute.has(english) ? english : null

        if (!resolved) {
          broken.push(`${entry.relPath} -> ${target}`)
          continue
        }

        const list = backlinks[resolved] ?? []
        if (!list.includes(entry.route)) list.push(entry.route)
        backlinks[resolved] = list
      }
    }

    if (broken.length > 0) {
      console.warn(`[content] ${broken.length} unresolved wiki link(s):`)
      for (const line of broken) console.warn(`  ${line}`)
    }

    fileList = files.map((file) => file.relPath).join('|')
    cache = { entries, backlinks }
    return cache
  }

  function searchCorpus(lang: string, section: string) {
    const index = cache ?? build()
    return index.entries
      .filter((entry) => entry.lang === lang && entry.section === section)
      .map((entry) => ({
        route: entry.route,
        text: plainText(readPage(entry.relPath, entry.lang)).toLowerCase(),
      }))
  }

  return {
    name: 'bh-content-index',

    configResolved(config) {
      root = config.root
      isBuild = config.command === 'build'
    },

    resolveId(id) {
      if (id === CONTENT_MODULE || id.startsWith(SEARCH_PREFIX)) return `\0${id}`
      return null
    },

    load(id) {
      if (id === `\0${CONTENT_MODULE}`) {
        const index = cache ?? build()
        return [
          `export const entries = ${JSON.stringify(index.entries)}`,
          `export const backlinks = ${JSON.stringify(index.backlinks)}`,
        ].join('\n')
      }

      if (id.startsWith(`\0${SEARCH_PREFIX}`)) {
        const [lang, section] = id.slice(SEARCH_PREFIX.length + 1).split('/')
        return `export const corpus = ${JSON.stringify(searchCorpus(lang ?? '', section ?? ''))}`
      }

      return null
    },

    buildStart() {
      build()

      // Assets are published at the path Obsidian and the site already agree on,
      // so an embed written in the vault needs no rewriting for either. In dev
      // there is nothing to emit: Vite already serves content/ straight off disk
      // at that exact path, and emitFile() is build-only.
      if (!isBuild) return

      for (const asset of assets) {
        this.emitFile({
          type: 'asset',
          fileName: `content/${asset.relPath}`,
          source: readFileSync(asset.absPath),
        })
      }
    },

    configureServer(server) {
      const onChange = (file: string) => {
        if (!file.replace(/\\/g, '/').includes('/content/')) return

        const before = fileList
        cache = null
        // An editor saving through a temp file or a rename can remove a file
        // between the scan and the read. The event for that removal follows and
        // rebuilds again, so this pass is skipped rather than killing the server.
        try {
          build()
        } catch (error) {
          console.warn(`[content] index rebuild skipped: ${(error as Error).message}`)
          return
        }

        for (const [id, mod] of server.moduleGraph.idToModuleMap) {
          if (id.startsWith('\0virtual:bh-')) server.moduleGraph.invalidateModule(mod)
        }

        // Adding or removing a file changes the wiki-link plugin's file list,
        // and that list is fixed when the MDX plugin is constructed — only a
        // restart picks it up. Editing an existing file just needs a reload.
        if (fileList !== before) void server.restart()
        else server.environments.client.hot.send({ type: 'full-reload' })
      }

      server.watcher.on('add', onChange)
      server.watcher.on('unlink', onChange)
      server.watcher.on('change', onChange)
    },
  }
}
