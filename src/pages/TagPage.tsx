import { useParams } from 'react-router'

import { ContentList } from '@/components/content/ContentList'
import { MarkdownPage } from '@/components/content/MarkdownPage'
import { SectionHeading } from '@/components/ui/Text'
import { humanizeTag, listTagged, tagPath, type ContentEntry } from '@/content'
import { useContentEntry } from '@/content/useContentEntry'
import { useT } from '@/i18n/useT'
import { NotFoundPage } from './NotFoundPage'

function Group({
  title,
  entries,
  showDate,
}: {
  title: string
  entries: ContentEntry[]
  showDate?: boolean
}) {
  if (entries.length === 0) return null

  return (
    <section className="space-y-4">
      <SectionHeading>{title}</SectionHeading>
      <ContentList entries={entries} showDate={showDate} emptyText="" />
    </section>
  )
}

/** A tag's own page from `content/<lang>/tags/<tag>.md`, then every page carrying it. */
export function TagPage() {
  const { tag = '' } = useParams()
  const { lang, t } = useT()
  const found = useContentEntry(tagPath(tag))
  const { docs, notes } = listTagged(lang, tag)

  if (!found && docs.length === 0 && notes.length === 0) return <NotFoundPage />

  return (
    <div className="space-y-10">
      {found ? (
        <MarkdownPage entry={found.entry} isFallback={found.isFallback} />
      ) : (
        <h1 className="text-3xl font-bold text-fg-3">{humanizeTag(tag)}</h1>
      )}
      <Group title={t.docs.title} entries={docs} />
      <Group title={t.notes.title} entries={notes} showDate />
      {docs.length === 0 && notes.length === 0 ? <p className="text-fg-1">{t.tags.empty}</p> : null}
    </div>
  )
}
