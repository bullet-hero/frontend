import { createContext } from 'react'

import { DEFAULT_LANG, dicts, type Dict, type Lang } from './index'

export type LangContextValue = {
  lang: Lang
  t: Dict
}

export const LangContext = createContext<LangContextValue>({
  lang: DEFAULT_LANG,
  t: dicts[DEFAULT_LANG],
})
