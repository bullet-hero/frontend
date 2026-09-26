import { isLang, type Lang } from '@/i18n'

// Addresses carry no language: `/docs/editor` is the same link for every
// reader, and the language comes from their choice (cookie) or the browser.
// A prefixed address still exists - it is how a link forces a language, and
// what search engines index per translation - but it never survives in the
// address bar: `main.tsx` splits it off before the router sees the path.

/** Splits a leading language segment off a path: `/ru/docs` -> `ru` + `/docs`. */
export function splitLang(pathname: string): { lang: Lang | undefined; path: string } {
  const match = /^\/([^/]+)(\/.*)?$/.exec(pathname)
  const head = match?.[1]
  if (!isLang(head)) return { lang: undefined, path: pathname }
  return { lang: head, path: match?.[2] || '/' }
}
