import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'

// The canonical origin only affects absolute URLs in the head (og:url, the
// canonical link, the sitemap). Override it per environment rather than
// hard-coding a domain into the source.
const ORIGIN = process.env.SITE_ORIGIN ?? 'https://bullethero.vertoker.net'

const DIST = 'dist'
const SERVER_ENTRY = join(process.cwd(), DIST, 'server', 'entry-server.js')

// Restated rather than imported from src/entry-server.tsx: this script is
// compiled by the node tsconfig, which has no JSX and resolves modules the Node
// way, and importing across that boundary drags the whole client program into
// it. The shape is the contract between the two — keep them in step.
type Lang = string

type PageMeta = {
  path: string
  bare: string
  lang: Lang
  title: string
  description: string
  canonical: string
  alternates: { lang: Lang; path: string }[]
  ogType: 'article' | 'website'
  updated?: string
}

/**
 * Link previews (Discord, Telegram, ...) cache the image by its URL, so a
 * replaced og.png would never show up under the old one. The content hash in
 * the query changes exactly when the file does.
 */
const OG_IMAGE = `/og.png?v=${createHash('sha256').update(readFileSync('public/og.png')).digest('hex').slice(0, 8)}`

type ServerModule = {
  /** Every language with a strings file, English first. */
  LANGS: readonly Lang[]
  /** BCP 47 locale of each language, from its strings file (`zh-CN`). */
  LOCALES: Readonly<Record<Lang, string>>
  render: (path: string, lang: Lang, origin: string) => Promise<string>
  collectPages: () => PageMeta[]
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** Open Graph wants a territory with an underscore, `zh_CN`, not `zh-CN`. */
function ogLocale(locales: ServerModule['LOCALES'], lang: Lang): string {
  return locales[lang].replace('-', '_')
}

function head(page: PageMeta, locales: ServerModule['LOCALES']): string {
  const url = `${ORIGIN}${page.canonical}`
  const title = escapeHtml(page.title)
  const description = escapeHtml(page.description)

  const tags = [
    `<title>${title}</title>`,
    `<meta name="description" content="${description}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="${page.ogType}" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${ORIGIN}${OG_IMAGE}" />`,
    `<meta property="og:locale" content="${ogLocale(locales, page.lang)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ]

  for (const alt of page.alternates) {
    if (alt.lang !== page.lang)
      tags.push(`<meta property="og:locale:alternate" content="${ogLocale(locales, alt.lang)}" />`)
  }

  for (const alt of page.alternates) {
    tags.push(`<link rel="alternate" hreflang="${alt.lang}" href="${ORIGIN}${alt.path}" />`)
  }

  // x-default is the address that picks a language by itself, which is exactly
  // what the bare one does.
  tags.push(`<link rel="alternate" hreflang="x-default" href="${ORIGIN}${page.bare}" />`)

  return tags.join('\n    ')
}

// Only real translations are listed: an untranslated page is prerendered so its
// link works, but it is a copy of the English original and says so through its
// canonical, so listing it here would only feed crawlers a duplicate.
function sitemap(pages: PageMeta[]): string {
  const urls = pages
    .filter((page) => page.canonical === page.path)
    .map((page) => {
      const alternates = page.alternates
        .map(
          (alt) =>
            `    <xhtml:link rel="alternate" hreflang="${alt.lang}" href="${ORIGIN}${alt.path}" />`,
        )
        .join('\n')
        .concat(
          `\n    <xhtml:link rel="alternate" hreflang="x-default" href="${ORIGIN}${page.bare}" />`,
        )
      const lastmod = page.updated ? `\n    <lastmod>${page.updated}</lastmod>` : ''

      return `  <url>\n    <loc>${ORIGIN}${page.path}</loc>${lastmod}\n${alternates}\n  </url>`
    })
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls}
</urlset>
`
}

// index.html carries a placeholder <title> for the dev server. Every generated
// page supplies its own, so the placeholder has to go or the document ends up
// with two — which crawlers and link unfurlers read inconsistently.
function stripTemplateTitle(html: string): string {
  return html.replace(/\s*<title>[^<]*<\/title>/, '')
}

function write(path: string, contents: string) {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, contents, 'utf8')
}

async function main() {
  const template = readFileSync(join(DIST, 'index.html'), 'utf8')
  const server = (await import(pathToFileURL(SERVER_ENTRY).href)) as ServerModule

  const pages = server.collectPages()
  let failures = 0

  for (const page of pages) {
    try {
      const body = await server.render(page.bare, page.lang, ORIGIN)
      const html = stripTemplateTitle(template)
        .replace('<html lang="en">', `<html lang="${page.lang}">`)
        .replace('</head>', `  ${head(page, server.LOCALES)}\n  </head>`)
        .replace('<div id="root"></div>', `<div id="root">${body}</div>`)

      write(join(DIST, page.path, 'index.html'), html)
    } catch (error) {
      failures += 1
      console.error(`[prerender] ${page.path}: ${String(error)}`)
    }
  }

  // A 404 per language: nginx serves it for any address with no prerendered
  // file, picked by the address's prefix or else by the reader's language, so
  // the shell it falls back to must already speak that language.
  for (const lang of server.LANGS) {
    const notFound = pages.find((page) => page.path === `/${lang}`)
    if (!notFound) continue

    const html = stripTemplateTitle(template)
      .replace('<html lang="en">', `<html lang="${lang}">`)
      .replace(
        '</head>',
        `  <title>Bullet Hero</title>\n    <meta name="robots" content="noindex" />\n  </head>`,
      )
    write(join(DIST, lang, '404.html'), html)
  }

  write(join(DIST, 'sitemap.xml'), sitemap(pages))
  write(join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${ORIGIN}/sitemap.xml\n`)

  console.log(`[prerender] ${pages.length - failures}/${pages.length} pages written`)
  if (failures > 0) process.exitCode = 1
}

await main()
