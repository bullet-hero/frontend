import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'

import { routes } from '@/app/routes'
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

const router = createBrowserRouter(routes)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
