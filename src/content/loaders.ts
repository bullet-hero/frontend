import type { ComponentType, ReactNode } from 'react'

export type MdComponent = ComponentType<{
  components?: Record<string, ComponentType<{ children?: ReactNode }>>
}>

// Vite splits every markdown file into its own chunk, so a page's prose is
// fetched only when that page is opened. The promise is cached because React's
// `use` needs a stable reference across renders.
const modules = import.meta.glob<{ default: MdComponent }>('/content/**/*.md')
const pending = new Map<string, Promise<MdComponent>>()

export function loadBody(importPath: string): Promise<MdComponent> {
  const cached = pending.get(importPath)
  if (cached) return cached

  const loader = modules[importPath]
  if (!loader) return Promise.reject(new Error(`No markdown module for ${importPath}`))

  const promise = loader().then((mod) => mod.default)
  pending.set(importPath, promise)
  return promise
}
