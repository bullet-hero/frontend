import { Suspense, use } from 'react'

import { Spinner } from '@/components/ui/Spinner'
import { Chip } from '@/components/ui/Text'
import type { ContentEntry } from '@/content'
import { loadBody } from '@/content/loaders'
import { useT } from '@/i18n/useT'
import { mdComponents } from './mdComponents'

function Body({ entry }: { entry: ContentEntry }) {
  const Content = use(loadBody(entry.importPath))

  // The rule guards against components built during render, which lose their
  // state on every pass. This one is not built here: it is a compiled markdown
  // module, and `loadBody` caches the promise per file, so the same component
  // identity comes back for the lifetime of the page.
  // eslint-disable-next-line react-hooks/static-components
  return <Content components={mdComponents} />
}

function FallbackNotice() {
  const { t } = useT()

  return (
    <p className="mb-6 rounded-control border-l-4 border-warning bg-bg-2 px-4 py-3 text-sm text-warning">
      {t.content.untranslated}
    </p>
  )
}

type MarkdownPageProps = {
  entry: ContentEntry
  /** True when the reader's language has no translation and English is shown. */
  isFallback?: boolean
}

// Docs tag every page with the audiences it is written for, so the reader sees
// at a glance whether a page is for players, level authors or developers.

function Tags({ tags }: { tags: string[] }) {
  return (
    <div className="mb-4 flex flex-wrap gap-1">
      {tags.map((tag) => (
        <Chip key={tag}>{tag}</Chip>
      ))}
    </div>
  )
}

export function MarkdownPage({ entry, isFallback = false }: MarkdownPageProps) {
  return (
    <article>
      {isFallback ? <FallbackNotice /> : null}
      {entry.section === 'docs' && entry.tags.length > 0 ? <Tags tags={entry.tags} /> : null}
      <div className="markdown" lang={entry.lang}>
        <Suspense
          fallback={
            <div className="flex justify-center py-12">
              <Spinner />
            </div>
          }
        >
          <Body entry={entry} />
        </Suspense>
      </div>
    </article>
  )
}
