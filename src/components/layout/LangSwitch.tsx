import { Link, useLocation } from 'react-router'

import { LANGS, type Lang } from '@/i18n'
import { useT } from '@/i18n/useT'
import { cn } from '@/lib/cn'
import { storeLang } from '@/lib/cookies'
import { swapLang } from '@/lib/paths'

const labels: Record<Lang, string> = { en: 'EN', ru: 'RU' }

/** Swaps segment 1 of the current path, keeping everything after it. */
export function LangSwitch() {
  const { lang, t } = useT()
  const { pathname, search, hash } = useLocation()

  return (
    <div className="flex items-center gap-1" role="group" aria-label={t.ui.language}>
      {LANGS.map((code) => (
        <Link
          key={code}
          to={`${swapLang(pathname, code)}${search}${hash}`}
          lang={code}
          aria-current={code === lang ? 'true' : undefined}
          onClick={() => storeLang(code)}
          className={cn(
            'rounded-small px-2 py-1 text-sm transition-colors focus-visible:outline-none',
            code === lang
              ? 'bg-bg-checked text-fg-3'
              : 'text-fg-1 hover:bg-bg-hovered hover:text-fg-2 focus-visible:bg-bg-hovered',
          )}
        >
          {labels[code]}
        </Link>
      ))}
    </div>
  )
}
