import { ContentList } from '@/components/content/ContentList'
import { ContentSearch } from '@/components/content/ContentSearch'
import { listSection, sortByDate } from '@/content'
import { useT } from '@/i18n/useT'

export function NotesIndexPage() {
  const { lang, t } = useT()

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold text-fg-3">{t.notes.title}</h1>
      <ContentSearch section="notes" label={t.notes.search} />
      <ContentList
        entries={sortByDate(listSection(lang, 'notes'))}
        showDate
        emptyText={t.notes.empty}
      />
    </div>
  )
}
