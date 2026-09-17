import { StrictMode } from 'react'
import { renderToReadableStream } from 'react-dom/server'
import { createStaticHandler, createStaticRouter, StaticRouterProvider } from 'react-router'

import { routes } from '@/app/routes'
import { entries } from '@/content'
import { en, LANGS, ru, type Lang } from '@/i18n'

export { entries } from '@/content'
export { LANGS } from '@/i18n'

const dicts = { en, ru }

/** Everything the prerender script needs about one page. */
export type PageMeta = {
  /** Canonical path including the language prefix. */
  path: string
  lang: Lang
  title: string
  description: string
  /** The same page in the other languages, for hreflang. */
  alternates: { lang: Lang; path: string }[]
}

/** Static routes that exist in every language, independent of content. */
const staticPaths = ['', 'docs', 'notes']

// The prerenderer needs the very same route list the browser router uses, so it
// is imported rather than restated. A page missing here would ship as an empty
// shell that only fills in after hydration — exactly what prerendering is meant
// to prevent.

/** Every path to prerender, with the metadata its HTML head needs. */
export function collectPages(): PageMeta[] {
  const pages: PageMeta[] = []
  const paths = new Set<string>()

  for (const lang of LANGS) {
    for (const path of staticPaths) {
      paths.add(path ? `/${lang}/${path}` : `/${lang}`)
    }
  }

  for (const entry of entries) paths.add(entry.route)

  for (const full of paths) {
    const [, rawLang, ...rest] = full.split('/')
    const lang = (rawLang ?? 'en') as Lang
    const t = dicts[lang]
    const languageless = `/${rest.join('/')}`.replace(/\/$/, '')

    const entry = entries.find((item) => item.route === full)
    const title = entry
      ? `${entry.title} — Bullet Hero`
      : rest[0] === 'docs'
        ? `${t.docs.title} — Bullet Hero`
        : rest[0] === 'notes'
          ? `${t.notes.title} — Bullet Hero`
          : 'Bullet Hero'

    // Every page answers in every language — an untranslated one falls back to
    // the English body with a notice — so each has a real hreflang sibling.
    const alternates = LANGS.filter((other) => other !== lang).map((other) => ({
      lang: other,
      path: `/${other}${languageless}`,
    }))

    pages.push({
      path: full,
      lang,
      title,
      description: entry?.excerpt || t.home.tagline,
      alternates,
    })
  }

  return pages.sort((a, b) => a.path.localeCompare(b.path))
}

/**
 * Renders one route to HTML.
 *
 * Streaming, not `renderToString`: page bodies are lazily imported chunks, and
 * only a streaming renderer waits for suspended boundaries. `allReady` is what
 * turns "a spinner in every file" into the actual prose.
 */
export async function render(path: string, origin: string): Promise<string> {
  const handler = createStaticHandler(routes)
  const request = new Request(`${origin}${path}`)
  const context = await handler.query(request)

  if (context instanceof Response) {
    throw new Error(`Route ${path} produced a redirect, which prerendering cannot follow`)
  }

  const router = createStaticRouter(routes, context)
  const stream = await renderToReadableStream(
    <StrictMode>
      <StaticRouterProvider router={router} context={context} />
    </StrictMode>,
  )

  await stream.allReady

  return new Response(stream).text()
}
