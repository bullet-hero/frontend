import { DEFAULT_LANG as DEFAULT, LANGS as ALL, raw, VERSION } from 'virtual:bh-i18n'

import type { Dict, Lang } from './dict.generated.ts'

export type { Dict, Lang }

type Tree = { [key: string]: string | Tree }

const PLURAL_CATEGORIES = new Set(['zero', 'one', 'two', 'few', 'many', 'other'])

// The strings files are plain data, so everything that depends on a value is
// expressed in them as data too: `{name}` for a substitution, a `one` / `few` /
// `many` / `other` map for a count. Here that data becomes the functions the
// generated `Dict` type promises. The shapes were validated at build time
// against en.yaml, which is what makes the cast at the end safe.

function isForms(value: string | Tree): value is Record<string, string> {
  if (typeof value === 'string' || !('other' in value)) return false
  return Object.keys(value).every((key) => PLURAL_CATEGORIES.has(key))
}

function fill(text: string, vars: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  )
}

function compile(tree: Tree, locale: string): unknown {
  const rules = new Intl.PluralRules(locale)
  const walk = (node: string | Tree): unknown => {
    if (typeof node === 'string') {
      return /\{\w+\}/.test(node)
        ? (vars: Record<string, string | number>) => fill(node, vars)
        : node
    }
    if (isForms(node)) {
      return (count: number) => fill(node[rules.select(count)] ?? node.other ?? '', { count })
    }
    return Object.fromEntries(Object.entries(node).map(([key, child]) => [key, walk(child)]))
  }
  return walk(tree)
}

/** Every language with a strings file in `content/frontend/`, English first. */
/** The site version (`fv`), kept in the docs repo beside the strings. */
export const SITE_VERSION = VERSION

export const LANGS = ALL as readonly Lang[]

export const DEFAULT_LANG = DEFAULT as Lang

export function isLang(value: string | undefined): value is Lang {
  return value !== undefined && (LANGS as readonly string[]).includes(value)
}

const tree = raw as Record<Lang, Tree>

/** The site's strings per language, compiled from `content/frontend/<lang>.yaml`. */
export const dicts = Object.fromEntries(
  LANGS.map((lang) => {
    const meta = tree[lang].meta
    const locale = typeof meta === 'object' && typeof meta.locale === 'string' ? meta.locale : lang
    return [lang, compile(tree[lang], locale)]
  }),
) as Record<Lang, Dict>
