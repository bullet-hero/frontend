/// <reference types="vite/client" />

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

declare module 'virtual:bh-i18n' {
  /** Codes of the languages that have a strings file, English first. */
  export const LANGS: string[]
  export const DEFAULT_LANG: string
  /** Site version, `fv` in the Bullet Hero scheme (game `gv`, SDK `sv`, backend `bv`), `version.fv` in `content/values.yaml`. */
  export const VERSION: string
  /** Validated, English-backfilled string trees; `src/i18n` compiles them into `Dict`. */
  export const raw: Record<string, unknown>
}

declare module 'virtual:bh-search/*' {
  export const corpus: { route: string; text: string }[]
}
