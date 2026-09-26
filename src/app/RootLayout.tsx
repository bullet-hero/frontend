import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router'

import { CookieBanner } from '@/components/consent/CookieBanner'
import { SiteFooter } from '@/components/layout/SiteFooter'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { pageTitle } from '@/content/title'
import { useT } from '@/i18n/useT'

/** Wraps every page in the site chrome. */
export function RootLayout() {
  const { lang } = useT()
  const { pathname } = useLocation()

  // The prerendered head only titles the page a visit starts on; every later
  // client-side navigation and every language switch retitles the tab here.
  useEffect(() => {
    document.title = pageTitle(lang, pathname.replace(/\/+$/, ''))
  }, [lang, pathname])

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Outlet />
      </main>
      <SiteFooter />
      <CookieBanner />
    </div>
  )
}
