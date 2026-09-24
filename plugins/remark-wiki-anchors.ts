import { slug } from 'github-slugger'
import type { Root } from 'mdast'
import { visit } from 'unist-util-visit'

type WikiLinkData = { path?: unknown; hProperties?: { href?: unknown } }

// `@flowershow/remark-wiki-link` slugs the heading of `[[page#Some Heading]]`
// only when it builds the URL itself; with a permalink map — which this site
// always passes — it appends the heading verbatim, so the href reads
// `#Some Heading` and never meets the `some-heading` id that rehype-slug writes.
// This pass rewrites the anchor with the same slugger rehype-slug uses.

/** Turns `[[page#Some Heading]]` anchors into the ids rehype-slug gives headings. */
export function remarkWikiAnchors() {
  return (tree: Root) => {
    visit(tree, (node) => {
      if ((node.type as string) !== 'wikiLink') return
      const data = node.data as WikiLinkData | undefined
      if (!data || typeof data.path !== 'string') return

      const hash = data.path.indexOf('#')
      if (hash < 0) return

      const path = `${data.path.slice(0, hash)}#${slug(data.path.slice(hash + 1))}`
      data.path = path
      if (data.hProperties && typeof data.hProperties.href === 'string')
        data.hProperties.href = path
    })
  }
}
