import { useContext } from 'react'

import { LangContext } from './LangContext'

/** Current language plus its dictionary. Provided by `LangGuard`. */
export function useT() {
  return useContext(LangContext)
}
