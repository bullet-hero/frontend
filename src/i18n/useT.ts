import { useContext } from 'react'

import { LangContext } from './LangContext'

/** Current language plus its dictionary. Provided by `LangProvider`. */
export function useT() {
  return useContext(LangContext)
}
