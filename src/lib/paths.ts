import type { Lang } from '@/i18n'

/** Builds a language-prefixed path. Every internal link goes through here. */
export function localePath(lang: Lang, path = ''): string {
  const rest = path.replace(/^\/+/, '')
  return rest ? `/${lang}/${rest}` : `/${lang}`
}

// A canonical URL always carries the language prefix, so switching language is
// a rewrite of segment 1 and nothing else — the rest of the path, the query and
// the hash survive untouched.

/** Rewrites the language segment of a path, keeping the rest of it. */
export function swapLang(pathname: string, lang: Lang): string {
  const segments = pathname.split('/').filter(Boolean)
  segments[0] = lang
  return `/${segments.join('/')}`
}
