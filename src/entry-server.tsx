import { StrictMode } from 'react'
import { prerender } from 'react-dom/static'
import { createStaticHandler, createStaticRouter, StaticRouterProvider } from 'react-router'

import { routes } from '@/app/routes'
import { allTags, entries, findEntry, hasTranslation, tagPath } from '@/content'
import { pageTitle } from '@/content/title'
import { dicts, LANGS, type Lang } from '@/i18n'
import { LangProvider } from '@/i18n/LangProvider'

export { entries } from '@/content'
export { LANGS } from '@/i18n'

/** BCP 47 locale of each language, for the Open Graph tags the prerender writes. */
export const LOCALES = Object.fromEntries(LANGS.map((lang) => [lang, dicts[lang].meta.locale]))

/** Everything the prerender script needs about one page. */
export type PageMeta = {
  /** Path including the language prefix: where the HTML is written, and the URL
      search engines see for this translation. */
  path: string
  /** The same page without the prefix, the address readers use (`/` for home). */
  bare: string
  lang: Lang
  title: string
  description: string
  /** The URL search engines should index: `path` itself, or the English
      original when this language only shows it as a fallback. */
  canonical: string
  /** Every language that really has this page, this one included when it does. */
  alternates: { lang: Lang; path: string }[]
  /** Open Graph type: docs and notes are articles, the rest is the site. */
  ogType: 'article' | 'website'
  /** `YYYY-MM-DD` of the last change, for the sitemap's `lastmod`. */
  updated?: string
}

/** Static routes that exist in every language, independent of content. */
const staticPaths = ['', '/docs', '/notes']

// The prerenderer needs the very same route list the browser router uses, so it
// is imported rather than restated. A page missing here would ship as an empty
// shell that only fills in after hydration — exactly what prerendering is meant
// to prevent.
//
// Every language gets every page, translated or not: an untranslated one
// renders the English body with the "not translated" notice, exactly as the
// client does. Without its own file nginx would answer 404 for it, so a shared
// /ru/download link would break. Such a page points its canonical at the English
// original and lists only real translations in hreflang, so search engines index
// each text once.

/** Every path to prerender, with the metadata its HTML head needs. */
export function collectPages(): PageMeta[] {
  const pages: PageMeta[] = []
  const paths = new Set<string>(staticPaths)
  for (const entry of entries) paths.add(entry.path)
  for (const tag of allTags()) paths.add(tagPath(tag))

  for (const languageless of paths) {
    const backed = entries.some((entry) => entry.path === languageless)
    // A page with no markdown behind it (home, a listing, a tag without its own
    // file) is generated in every language, so every language really has it.
    const real = backed ? LANGS.filter((lang) => hasTranslation(lang, languageless)) : [...LANGS]
    const alternates = real.map((lang) => ({ lang, path: `/${lang}${languageless}` }))

    for (const lang of LANGS) {
      const found = findEntry(lang, languageless)
      if (backed && !found) continue

      const t = dicts[lang]
      const full = `/${lang}${languageless}`
      const entry = found?.entry

      pages.push({
        path: full,
        bare: languageless || '/',
        lang,
        title: pageTitle(lang, languageless),
        description: entry?.excerpt || t.home.tagline,
        canonical: found?.isFallback ? found.entry.route : full,
        alternates,
        ogType: entry?.section === 'docs' || entry?.section === 'notes' ? 'article' : 'website',
        updated: entry ? entry.updated || entry.date || undefined : undefined,
      })
    }
  }

  return pages.sort((a, b) => a.path.localeCompare(b.path))
}

/**
 * Renders one route to HTML in one language. `path` is the bare path the router
 * knows; the language comes from the provider, as it does in the browser.
 *
 * `prerender`, not `renderToString` or a stream: page bodies are lazily
 * imported chunks, and `prerender` waits for every suspended boundary. Chunk
 * size is unbounded because React otherwise outlines any boundary over 12.8 KB -
 * a long page would ship its fallback spinner plus a hidden copy of the prose
 * that only a script swaps in, which is no prerender at all.
 */
export async function render(path: string, lang: Lang, origin: string): Promise<string> {
  const handler = createStaticHandler(routes)
  const request = new Request(`${origin}${path}`)
  const context = await handler.query(request)

  if (context instanceof Response) {
    throw new Error(`Route ${path} produced a redirect, which prerendering cannot follow`)
  }

  const router = createStaticRouter(routes, context)
  const { prelude } = await prerender(
    <StrictMode>
      <LangProvider initial={lang}>
        <StaticRouterProvider router={router} context={context} />
      </LangProvider>
    </StrictMode>,
    { progressiveChunkSize: Number.POSITIVE_INFINITY },
  )

  return new Response(prelude).text()
}
