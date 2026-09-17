import { DocsTree } from '@/components/content/DocsTree'
import { MarkdownPage } from '@/components/content/MarkdownPage'
import { ContentSearch } from '@/components/content/ContentSearch'
import { listSection, sortByOrder } from '@/content'
import { useContentEntry } from '@/content/useContentEntry'
import { useT } from '@/i18n/useT'
import { ContentList } from '@/components/content/ContentList'

export function DocsIndexPage() {
  const { lang, t } = useT()
  const landing = useContentEntry('/docs')

  return (
    <div className="flex flex-col gap-8 lg:flex-row">
      <DocsTree />
      <div className="min-w-0 flex-1 space-y-8">
        <ContentSearch section="docs" label={t.docs.search} />
        {landing ? (
          <MarkdownPage entry={landing.entry} isFallback={landing.isFallback} />
        ) : (
          <>
            <h1 className="text-3xl font-bold text-fg-3">{t.docs.title}</h1>
            <ContentList
              entries={sortByOrder(listSection(lang, 'docs'))}
              emptyText={t.docs.empty}
            />
          </>
        )}
      </div>
    </div>
  )
}
