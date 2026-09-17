import { Link } from 'react-router'

import logo from '@/assets/logo.png'

import { ContentList } from '@/components/content/ContentList'
import { SectionHeading } from '@/components/ui/Text'
import { listSection, sortByDate } from '@/content'
import { useT } from '@/i18n/useT'
import { localePath } from '@/lib/paths'

export function HomePage() {
  const { lang, t } = useT()
  const latest = sortByDate(listSection(lang, 'notes')).slice(0, 3)

  return (
    <div className="space-y-12">
      <section className="space-y-6">
        <div className="flex items-center gap-4 sm:gap-6">
          <img src={logo} alt="" width={128} height={128} className="size-16 shrink-0 sm:size-24" />
          <h1 className="text-3xl font-bold text-fg-3 sm:text-4xl">Bullet Hero</h1>
        </div>
        <p className="max-w-[60ch] text-lg">{t.home.tagline}</p>
        <div className="flex flex-wrap gap-gutter">
          <Link
            to={localePath(lang, 'download')}
            className="inline-flex h-10 items-center rounded-control border-2 border-btn-bg-focused bg-btn-bg-focused px-4 text-fg-3 transition-colors hover:border-accent hover:bg-accent focus-visible:border-fg-3 focus-visible:outline-none"
          >
            {t.home.play}
          </Link>
          <Link
            to={localePath(lang, 'docs')}
            className="inline-flex h-10 items-center rounded-control border-2 border-btn-bg bg-btn-bg px-4 text-btn-fg transition-colors hover:border-btn-bg-hovered hover:bg-btn-bg-hovered hover:text-fg-2 focus-visible:border-btn-bg-focused focus-visible:outline-none"
          >
            {t.home.readDocs}
          </Link>
        </div>
      </section>

      {latest.length > 0 ? (
        <section className="space-y-4">
          <SectionHeading>{t.home.latestNotes}</SectionHeading>
          <ContentList entries={latest} showDate emptyText={t.notes.empty} />
        </section>
      ) : null}
    </div>
  )
}
