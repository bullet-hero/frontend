import { useSyncExternalStore } from 'react'
import { Link } from 'react-router'

import { Button } from '@/components/ui/Button'
import { useT } from '@/i18n/useT'
import { consentStore, setConsent } from '@/lib/cookies'
import { localePath } from '@/lib/paths'

// Rendered as nothing until the effect has run. The page is prerendered to
// static HTML, so anything decided from document.cookie during render would be
// baked into the file and then flicker away for readers who already chose.

/** Bottom plate asking for cookie consent. Absent once a choice is recorded. */
export function CookieBanner() {
  const { lang, t } = useT()
  const consent = useSyncExternalStore(
    consentStore.subscribe,
    consentStore.getSnapshot,
    consentStore.getServerSnapshot,
  )

  if (consent !== 'unset') return null

  return (
    <div
      role="region"
      aria-label={t.consent.policy}
      className="sticky bottom-0 z-10 border-t border-bg-3 bg-bg-2"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <p className="flex-1 text-sm">
          {t.consent.text}{' '}
          <Link
            to={localePath(lang, 'notes/cookie-policy')}
            className="text-link transition-colors hover:underline"
          >
            {t.consent.policy}
          </Link>
        </p>
        <div className="flex gap-gutter">
          <Button
            variant="safe"
            className="flex-1 sm:flex-none"
            onClick={() => setConsent('accepted')}
          >
            {t.consent.accept}
          </Button>
          <Button className="flex-1 sm:flex-none" onClick={() => setConsent('declined')}>
            {t.consent.decline}
          </Button>
        </div>
      </div>
    </div>
  )
}
