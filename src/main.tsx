import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'

import { routes } from '@/app/routes'
import { DEFAULT_LANG, isLang, LANGS, type Lang } from '@/i18n'
import { LangProvider } from '@/i18n/LangProvider'
import { getStoredLang, storeLang } from '@/lib/cookies'
import { splitLang } from '@/lib/paths'
import './index.css'

// A deploy replaces every hashed chunk, so a tab opened before it asks for
// chunks that are gone and the lazy page import fails. Reloading fetches the new
// HTML with the new chunk names. The timestamp stops a reload loop when a chunk
// is missing from the new build too.

const RELOAD_KEY = 'bh-chunk-reload'
window.addEventListener('vite:preloadError', (event) => {
  let last = 0
  try {
    last = Number(sessionStorage.getItem(RELOAD_KEY) ?? 0)
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()))
  } catch {
    // Storage blocked: reload once anyway; the error page is the fallback.
  }
  if (Date.now() - last < 10_000) return
  event.preventDefault()
  window.location.reload()
})

// Which language the page opens in. A prefixed address (`/ru/docs`) forces its
// language and is then rewritten to the bare one, so the address bar and every
// copied link stay universal. Otherwise the reader's stored choice wins, then
// the language nginx already served (it read the cookie and Accept-Language),
// then the browser's list - the last one only matters in dev, where nothing is
// prerendered.

function initialLang(root: HTMLElement): Lang {
  const { lang: forced, path } = splitLang(window.location.pathname)
  if (forced) {
    storeLang(forced)
    const { search, hash } = window.location
    window.history.replaceState(window.history.state, '', `${path}${search}${hash}`)
    return forced
  }

  const stored = getStoredLang()
  if (stored) return stored

  const served = document.documentElement.lang
  if (root.hasChildNodes() && isLang(served)) return served

  for (const tag of navigator.languages) {
    const code = tag.toLowerCase().split('-')[0]
    const match = LANGS.find((lang) => lang === code)
    if (match) return match
  }
  return DEFAULT_LANG
}

const root = document.getElementById('root')!
const lang = initialLang(root)
const router = createBrowserRouter(routes)

createRoot(root).render(
  <StrictMode>
    <LangProvider initial={lang}>
      <RouterProvider router={router} />
    </LangProvider>
  </StrictMode>,
)
