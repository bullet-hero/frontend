import { createContext } from 'react'

import { DEFAULT_LANG, dicts, type Dict, type Lang } from './index'

export type LangContextValue = {
  lang: Lang
  t: Dict
  /** Switches the whole site to `lang` and remembers the choice. */
  setLang: (lang: Lang) => void
}

export const LangContext = createContext<LangContextValue>({
  lang: DEFAULT_LANG,
  t: dicts[DEFAULT_LANG],
  setLang: () => {},
})
