import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'

import { storeLang } from '@/lib/cookies'
import { dicts, type Lang } from './index'
import { LangContext } from './LangContext'

/** Holds the site language above the router, so switching it keeps the page and its address. */
export function LangProvider({ initial, children }: { initial: Lang; children: ReactNode }) {
  const [lang, setLangState] = useState(initial)

  const setLang = useCallback((next: Lang) => {
    storeLang(next)
    setLangState(next)
  }, [])

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const value = useMemo(() => ({ lang, t: dicts[lang], setLang }), [lang, setLang])
  return <LangContext value={value}>{children}</LangContext>
}
