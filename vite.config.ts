import mdx from '@mdx-js/rollup'
import rehypeShiki from '@shikijs/rehype'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import rehypeAutolinkHeadings from 'rehype-autolink-headings'
import rehypeCallouts from 'rehype-callouts'
import rehypeSlug from 'rehype-slug'
import remarkFrontmatter from 'remark-frontmatter'
import remarkGfm from 'remark-gfm'
import remarkFlexibleMarkers from 'remark-flexible-markers'
import wikiLink from '@flowershow/remark-wiki-link'
import { defineConfig } from 'vite'

import { contentIndex } from './plugins/content-index.ts'
import { i18n, scanLangs } from './plugins/i18n.ts'
import { remarkWikiAnchors } from './plugins/remark-wiki-anchors.ts'
import { remarkWikiTitles } from './plugins/remark-wiki-titles.ts'
import { scanAssets, scanContent, wikiLinkConfig } from './plugins/content-scan.ts'
import { values } from './plugins/values.ts'

const root = fileURLToPath(new URL('.', import.meta.url))

// The wiki-link plugin takes its file list up front, so the content tree is
// scanned once here, before the plugin chain is built. Adding or removing a
// markdown file therefore needs a dev-server restart; the content-index plugin
// triggers one itself when it sees the tree change.
const content = scanContent(root)
const assets = scanAssets(root)

export default defineConfig({
  plugins: [
    // `{{v:...}}` / `{{ui:...}}` become plain text before MDX parses the page,
    // so a placeholder works anywhere text does. Must precede the MDX plugin.
    values(scanLangs(root)),
    {
      enforce: 'pre',
      ...mdx({
        // Plain markdown, not MDX: `{` and `<` stay literal characters, so a
        // note written in Obsidian can never be broken by JSX parsing.
        format: 'md',
        mdExtensions: ['.md'],
        remarkPlugins: [
          remarkFrontmatter,
          remarkGfm,
          // Obsidian's ==highlight==, which GFM itself does not cover.
          remarkFlexibleMarkers,
          [wikiLink, wikiLinkConfig(content, assets)],
          remarkWikiAnchors,
          remarkWikiTitles,
        ],
        rehypePlugins: [
          rehypeSlug,
          [
            rehypeAutolinkHeadings,
            { behavior: 'wrap', properties: { className: 'heading-anchor' } },
          ],
          rehypeCallouts,
          [
            rehypeShiki,
            {
              theme: 'github-dark-default',
              // The theme's own near-black would sit a rung off our surface
              // scale; remap it onto --color-bg-3 instead of overriding later.
              colorReplacements: { '#0d1117': '#252526' },
              langs: ['ts', 'tsx', 'js', 'json', 'csharp', 'bash', 'yaml', 'css', 'md'],
            },
          ],
        ],
      }),
    },
    // Fast Refresh must also cover compiled markdown, which reaches this
    // plugin as JSX. Plain .ts modules are left alone.
    react({ include: /\.(jsx|tsx|md)$/ }),
    tailwindcss(),
    contentIndex(),
    i18n(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
