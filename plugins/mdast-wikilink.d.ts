import 'mdast'

// @flowershow/remark-wiki-link puts this node in the tree but ships no mdast
// augmentation, so without this declaration every visitor would have to cast
// its way past the node union. Declaring it once keeps the contract readable.
declare module 'mdast' {
  interface WikiLink extends Literal {
    type: 'wikiLink'
    data?: {
      /** Resolved target: language-less for pages, `/content/...` for assets. */
      path?: string
      existing?: boolean
    }
  }

  interface RootContentMap {
    wikiLink: WikiLink
  }

  interface PhrasingContentMap {
    wikiLink: WikiLink
  }
}
