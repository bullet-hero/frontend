import { findEntry } from '@/content'
import { useT } from '@/i18n/useT'

/** Resolves a language-less path to an entry, reporting an English fallback. */
export function useContentEntry(path: string) {
  const { lang } = useT()
  return findEntry(lang, path)
}
