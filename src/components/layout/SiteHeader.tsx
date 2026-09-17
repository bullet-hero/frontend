import { Link } from 'react-router'

import logo from '@/assets/logo.png'

import { useT } from '@/i18n/useT'
import { localePath } from '@/lib/paths'
import { LangSwitch } from './LangSwitch'
import { SiteNav } from './SiteNav'

export function SiteHeader() {
  const { lang, t } = useT()

  return (
    <header className="border-b border-bg-3 bg-bg-2">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:m-2 focus:rounded-control focus:bg-bg-3 focus:px-3 focus:py-2 focus:text-fg-3"
      >
        {t.nav.skipToContent}
      </a>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6 lg:px-8">
        <Link
          to={localePath(lang)}
          className="flex items-center gap-2 text-xl font-bold text-fg-3 transition-colors hover:text-fg-2 focus-visible:outline-none"
        >
          <img src={logo} alt="" width={28} height={28} className="size-7 rounded-small" />
          Bullet Hero
        </Link>
        <SiteNav className="order-3 w-full sm:order-none sm:w-auto" />
        <div className="ml-auto">
          <LangSwitch />
        </div>
      </div>
    </header>
  )
}
