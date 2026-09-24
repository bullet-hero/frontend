import { useEffect } from 'react'
import { useLocation, useNavigationType } from 'react-router'

// A docs page's body is its own lazy chunk, so on a client-side jump to
// `page#heading` the heading does not exist yet when the route changes, and the
// browser has nothing to scroll to. This waits for the anchor to appear, then
// scrolls to it. Back/forward (POP) is left alone: that is the browser's own
// restoration, and plain in-page `#anchor` clicks already scrolled natively.

/** Scrolls to the top on a docs navigation, or to `#hash` once it has rendered. */
export function useDocsScroll() {
  const { pathname, hash } = useLocation()
  const type = useNavigationType()

  useEffect(() => {
    if (type === 'POP') return
    if (!hash) {
      window.scrollTo({ top: 0 })
      return
    }

    const id = decodeURIComponent(hash.slice(1))
    const reveal = () => {
      const target = document.getElementById(id)
      target?.scrollIntoView({ block: 'start' })
      return target !== null
    }
    if (reveal()) return

    const watcher = new MutationObserver(() => {
      if (reveal()) watcher.disconnect()
    })
    watcher.observe(document.getElementById('content') ?? document.body, {
      childList: true,
      subtree: true,
    })
    const giveUp = setTimeout(() => watcher.disconnect(), 5000)
    return () => {
      watcher.disconnect()
      clearTimeout(giveUp)
    }
  }, [pathname, hash, type])
}
