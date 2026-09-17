import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'

// The canonical origin only affects absolute URLs in the head (og:url, the
// canonical link, the sitemap). Override it per environment rather than
// hard-coding a domain into the source.
const ORIGIN = process.env.SITE_ORIGIN ?? 'https://bullet-hero.com'

const DIST = 'dist'
const SERVER_ENTRY = join(process.cwd(), DIST, 'server', 'entry-server.js')

// Restated rather than imported from src/entry-server.tsx: this script is
// compiled by the node tsconfig, which has no JSX and resolves modules the Node
// way, and importing across that boundary drags the whole client program into
// it. The shape is the contract between the two — keep them in step.
type PageMeta = {
  path: string
  lang: 'en' | 'ru'
  title: string
  description: string
  alternates: { lang: 'en' | 'ru'; path: string }[]
}

type ServerModule = {
  render: (path: string, origin: string) => Promise<string>
  collectPages: () => PageMeta[]
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function head(page: PageMeta): string {
  const url = `${ORIGIN}${page.path}`
  const title = escapeHtml(page.title)
  const description = escapeHtml(page.description)

  const tags = [
    `<title>${title}</title>`,
    `<meta name="description" content="${description}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${ORIGIN}/og.png" />`,
    `<meta property="og:locale" content="${page.lang}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<link rel="alternate" hreflang="${page.lang}" href="${url}" />`,
  ]

  for (const alt of page.alternates) {
    tags.push(`<link rel="alternate" hreflang="${alt.lang}" href="${ORIGIN}${alt.path}" />`)
  }

  tags.push(`<link rel="alternate" hreflang="x-default" href="${ORIGIN}/en" />`)

  return tags.join('\n    ')
}

function sitemap(pages: PageMeta[]): string {
  const urls = pages
    .map((page) => {
      const alternates = [page, ...page.alternates]
        .map(
          (alt) =>
            `    <xhtml:link rel="alternate" hreflang="${alt.lang}" href="${ORIGIN}${alt.path}" />`,
        )
        .join('\n')

      return `  <url>\n    <loc>${ORIGIN}${page.path}</loc>\n${alternates}\n  </url>`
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
      const body = await server.render(page.path, ORIGIN)
      const html = stripTemplateTitle(template)
        .replace('<html lang="en">', `<html lang="${page.lang}">`)
        .replace('</head>', `  ${head(page)}\n  </head>`)
        .replace('<div id="root"></div>', `<div id="root">${body}</div>`)

      write(join(DIST, page.path, 'index.html'), html)
    } catch (error) {
      failures += 1
      console.error(`[prerender] ${page.path}: ${String(error)}`)
    }
  }

  // A 404 per language: nginx serves it for anything under /<lang>/ that has no
  // prerendered file, so the shell it falls back to must already speak the
  // right language.
  for (const lang of ['en', 'ru']) {
    const notFound = pages.find((page) => page.path === `/${lang}`)
    if (!notFound) continue

    const html = stripTemplateTitle(template)
      .replace('<html lang="en">', `<html lang="${lang}">`)
      .replace('</head>', `  <title>Bullet Hero</title>\n  </head>`)
    write(join(DIST, lang, '404.html'), html)
  }

  write(join(DIST, 'sitemap.xml'), sitemap(pages))
  write(join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${ORIGIN}/sitemap.xml\n`)

  console.log(`[prerender] ${pages.length - failures}/${pages.length} pages written`)
  if (failures > 0) process.exitCode = 1
}

await main()
