import { createContext } from 'react'

import { en } from './en'
import { DEFAULT_LANG, type Dict, type Lang } from './types'

export type LangContextValue = {
  lang: Lang
  t: Dict
}

export const LangContext = createContext<LangContextValue>({ lang: DEFAULT_LANG, t: en })
