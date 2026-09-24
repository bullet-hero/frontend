import type { Lang } from '@/i18n'

const LOCALES: Record<Lang, string> = { en: 'en-US', ru: 'ru-RU' }

/**
 * `2026-09-25` -> `September 25, 2026` / `25 сентября 2026 г.`. Pinned to UTC:
 * the value is a calendar date, and the prerender and the reader's browser must
 * print the same day or hydration mismatches.
 */
export function formatDate(lang: Lang, isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`)
  if (Number.isNaN(date.getTime())) return isoDate
  return new Intl.DateTimeFormat(LOCALES[lang], { dateStyle: 'long', timeZone: 'UTC' }).format(date)
}
