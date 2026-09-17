/// <reference types="vite/client" />

/** Site version, `fv` in the Bullet Hero scheme (game `gv`, SDK `sv`, backend `bv`). */
declare const __APP_VERSION__: string

declare module '*.md' {
  import type { ComponentType, ReactNode } from 'react'

  /** Compiled by @mdx-js/rollup in `format: 'md'`. */
  const MDXContent: ComponentType<{
    components?: Record<string, ComponentType<{ children?: ReactNode }>>
  }>
  export default MDXContent
}

declare module 'virtual:bh-content' {
  import type { ContentEntry } from '@/content/types'

  export const entries: ContentEntry[]
  /** Canonical route -> routes of the pages linking to it. */
  export const backlinks: Record<string, string[]>
}

declare module 'virtual:bh-search/*' {
  export const corpus: { route: string; text: string }[]
}
