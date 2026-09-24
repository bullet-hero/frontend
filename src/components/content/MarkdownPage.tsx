import { Suspense, use } from 'react'

import { Spinner } from '@/components/ui/Spinner'
import { editUrl, type ContentEntry } from '@/content'
import { loadBody } from '@/content/loaders'
import { useT } from '@/i18n/useT'
import { formatDate } from '@/lib/date'
import { mdComponents } from './mdComponents'
import { TagChip } from './TagChip'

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
        <TagChip key={tag} tag={tag} />
      ))}
    </div>
  )
}

/** Last change date from the content repo's history, and the way to propose the next one. */
function PageMeta({ entry }: { entry: ContentEntry }) {
  const { lang, t } = useT()

  return (
    <footer className="mt-12 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-t-2 border-bg-3 pt-4 text-sm text-fg-1">
      {entry.updated ? (
        <span>
          {t.content.updated}{' '}
          <time dateTime={entry.updated}>{formatDate(lang, entry.updated)}</time>
        </span>
      ) : null}
      <a
        href={editUrl(entry)}
        target="_blank"
        rel="noreferrer noopener"
        className="text-link hover:underline"
      >
        {t.pageMeta.edit}
      </a>
    </footer>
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
      {entry.section === 'docs' || entry.section === 'notes' ? <PageMeta entry={entry} /> : null}
    </article>
  )
}
