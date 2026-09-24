import type { Root } from 'mdast'
import { visit } from 'unist-util-visit'

type WikiLinkNode = {
  value?: unknown
  data?: { alias?: unknown; hName?: unknown; hProperties?: Record<string, unknown> }
}

// `@flowershow/remark-wiki-link` labels an alias-less `[[3_difficulty-curve]]`
// with the raw target, i.e. the file name. The page title cannot be written in
// here: it depends on the READER's language, and one compiled file serves every
// reader through the English fallback. So the link is only flagged, and the
// renderer swaps the label for the title in the reader's language.

/** Flags alias-less wiki-links so the renderer can label them with the target's title. */
export function remarkWikiTitles() {
  return (tree: Root) => {
    visit(tree, (node) => {
      if ((node.type as string) !== 'wikiLink') return
      const { value, data } = node as WikiLinkNode
      if (!data || data.alias || data.hName !== 'a' || !data.hProperties) return
      if (typeof value !== 'string') return

      const hash = value.indexOf('#')
      data.hProperties.dataWikiTitle = ''
      if (hash >= 0) data.hProperties.dataWikiHeading = value.slice(hash + 1)
    })
  }
}
