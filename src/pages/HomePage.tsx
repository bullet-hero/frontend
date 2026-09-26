import { Link } from 'react-router'

import logo from '@/assets/logo.png'

import { SectionHeading } from '@/components/ui/Text'
import { tagLabel, tagPath } from '@/content'
import { useT } from '@/i18n/useT'
import { localePath } from '@/lib/paths'

export function HomePage() {
  const { lang, t } = useT()

  return (
    <div className="space-y-12">
      <section className="space-y-6">
        <div className="flex items-center gap-4 sm:gap-6">
          <img src={logo} alt="" width={128} height={128} className="size-16 shrink-0 sm:size-24" />
          <h1 className="text-3xl font-bold text-fg-3 sm:text-4xl">Bullet Hero</h1>
        </div>
        <p className="max-w-[60ch] text-lg">{t.home.tagline}</p>
        <div className="flex flex-wrap items-center gap-gutter">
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
          <span className="text-sm text-fg-1">{t.home.status}</span>
        </div>
      </section>

      <section className="space-y-4">
        <SectionHeading>{t.home.rolesTitle}</SectionHeading>
        <ul className="grid gap-gutter sm:grid-cols-2">
          {Object.entries(t.home.roles).map(([role, pitch]) => (
            <li
              key={role}
              className="flex flex-col gap-3 rounded-control border-2 border-bg-3 bg-bg-2 p-4"
            >
              <span className="self-start rounded-small bg-bg-3 px-2 py-0.5 text-sm text-fg-2">
                {tagLabel(lang, role)}
              </span>
              <h3 className="text-lg font-bold text-fg-3">{pitch.title}</h3>
              <p className="flex-1">{pitch.body}</p>
              <Link
                to={localePath(lang, tagPath(role))}
                className="self-start text-link underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
              >
                {t.home.start} →
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
