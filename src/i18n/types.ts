import type { en } from './en'

export const LANGS = ['en', 'ru'] as const

export type Lang = (typeof LANGS)[number]

/** The English dictionary is the shape every other language must satisfy. */
export type Dict = typeof en

export const DEFAULT_LANG: Lang = 'en'

export function isLang(value: string | undefined): value is Lang {
  return value !== undefined && (LANGS as readonly string[]).includes(value)
}
