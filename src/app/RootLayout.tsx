import { useEffect } from 'react'
import { Outlet, useLocation, useParams } from 'react-router'

import { CookieBanner } from '@/components/consent/CookieBanner'
import { SiteFooter } from '@/components/layout/SiteFooter'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { pageTitle } from '@/content/title'
import { dicts, isLang, type Lang } from '@/i18n'
import { LangContext } from '@/i18n/LangContext'
import { NotFoundPage } from '@/pages/NotFoundPage'

// An unknown :lang is a 404, never a redirect to a known one. Redirecting would
// turn every typo into a silent rewrite and, worse, could bounce a crawler
// between /xx/notes and /en/notes forever. nginx already redirects paths that
// carry no prefix at all, so anything reaching here with a bad prefix is wrong,
// not merely unprefixed.

/** Validates `:lang`, provides the dictionary, and wraps every page in chrome. */
export function RootLayout() {
  const { lang: raw } = useParams()
  const { pathname } = useLocation()

  useEffect(() => {
    if (isLang(raw)) document.documentElement.lang = raw
  }, [raw])

  // The prerendered head only titles the page a visit starts on; every later
  // client-side navigation retitles the tab here.
  useEffect(() => {
    if (!isLang(raw)) return
    const rest = pathname.slice(`/${raw}`.length).replace(/\/+$/, '')
    document.title = pageTitle(raw, rest)
  }, [raw, pathname])

  if (!isLang(raw)) return <NotFoundPage />

  const lang: Lang = raw

  return (
    <LangContext value={{ lang, t: dicts[lang] }}>
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        <main id="content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
          <Outlet />
        </main>
        <SiteFooter />
        <CookieBanner />
      </div>
    </LangContext>
  )
}
