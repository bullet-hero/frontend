import { existsSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import type { Plugin } from 'vite'
import { isScalar, isMap, parseDocument, parse as parseYaml, Scalar } from 'yaml'

import { CONTENT_DIR } from './content-scan.ts'
import { I18N_DIR } from './i18n.ts'

/** Language-less values every page may show: `content/values.yaml`, flat dotted keys. */
export const VALUES_FILE = 'values.yaml'
/** The game's UI strings, one file per language: `content/game/<lang>.yaml`. */
export const GAME_DIR = 'game'

/** A number keeps how many decimals its source spelled, so `7.5` never turns into `7.50`. */
export type Value =
  { kind: 'number'; value: number; decimals: number | null } | { kind: 'string'; value: string }

export type ValueSource = {
  values: Map<string, Value>
  /** Plain-text UI labels per language; a language without a strings file is absent. */
  ui: Map<string, Map<string, string>>
  /** `Intl` locale per language, from the site strings' `meta.locale`. */
  locales: Map<string, string>
}

// A placeholder written wrong must fail loudly, not leak through as literal
// text: so the match is deliberately loose inside the braces (`{{v: x}}` is
// caught and reported as the key " x") and only the `v:` / `ui:` head is
// strict. `\{{` is the one escape and always means a literal `{{`.
const PLACEHOLDER = /\\\{\{|\{\{(v|ui):([^{}\n]*)\}\}/g

/** Parses `values.yaml`: a quoted value is a string, an unquoted one must be a number. */
export function parseValues(text: string, file = VALUES_FILE): Map<string, Value> {
  const doc = parseDocument(text)
  if (doc.errors.length > 0) throw new Error(`${file}: ${doc.errors[0]?.message}`)

  const values = new Map<string, Value>()
  if (doc.contents === null) return values
  if (!isMap(doc.contents)) throw new Error(`${file} must be a map of keys`)

  for (const pair of doc.contents.items) {
    const key = isScalar(pair.key) ? String(pair.key.value) : ''
    const node = pair.value
    if (!key || !isScalar(node)) throw new Error(`${file}: ${key || '?'} must be a single value`)

    if (
      node.type === Scalar.PLAIN &&
      typeof node.value === 'number' &&
      Number.isFinite(node.value)
    ) {
      // The number's own spelling decides its precision; an exponent leaves it to Intl.
      const source = node.range ? text.slice(node.range[0], node.range[1]) : String(node.value)
      const decimals = /e/i.test(source) ? null : (/\.(\d*)/.exec(source)?.[1]?.length ?? 0)
      values.set(key, { kind: 'number', value: node.value, decimals })
    } else if (node.type !== Scalar.PLAIN && typeof node.value === 'string') {
      values.set(key, { kind: 'string', value: node.value })
    } else {
      throw new Error(`${file}: ${key} must be a number or a quoted string`)
    }
  }
  return values
}

/** A number in the page's locale: its decimal mark, no grouping below 10 000, the source's decimals. */
export function formatNumber(value: number, decimals: number | null, locale: string): string {
  return new Intl.NumberFormat(locale, {
    useGrouping: 'min2',
    ...(decimals === null
      ? { maximumFractionDigits: 20 }
      : { minimumFractionDigits: decimals, maximumFractionDigits: decimals }),
  }).format(value)
}

// The game draws labels with Unity rich text, where any `<...>` is a tag and a
// tag never shows; a page wants the words only. `<noparse>` is the one tag whose
// body is shown verbatim, so its body survives the strip untouched.

/** A UI label as plain text: tags removed, line breaks and runs of spaces collapsed to one space. */
export function plainUiText(text: string): string {
  return text
    .split(/<noparse>([\s\S]*?)<\/noparse>/)
    .map((part, index) => (index % 2 === 1 ? part : part.replace(/<[^<>]*>/g, '')))
    .join('')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Parses one `game/<lang>.yaml` into plain-text labels. */
export function parseUi(text: string, file: string): Map<string, string> {
  const parsed: unknown = parseYaml(text)
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))
    throw new Error(`${file} must be a map of keys`)

  const labels = new Map<string, string>()
  for (const [key, value] of Object.entries(parsed)) {
    if (typeof value === 'string') labels.set(key, plainUiText(value))
  }
  return labels
}

function lineAt(text: string, offset: number): number {
  let line = 1
  for (let i = 0; i < offset; i++) if (text.charCodeAt(i) === 10) line++
  return line
}

/**
 * Replaces every `{{v:key}}` / `{{ui:key}}` in raw page source, before markdown
 * sees it. `file` names the page in errors; `lang` picks the UI strings and the
 * number format. Throws once per page, listing every bad key with its line.
 */
export function substitute(raw: string, file: string, lang: string, source: ValueSource): string {
  if (!raw.includes('{{')) return raw

  const errors: string[] = []
  const locale = source.locales.get(lang) ?? lang

  const result = raw.replace(
    PLACEHOLDER,
    (match: string, kind: string | undefined, key: string, offset: number) => {
      if (!kind) return '{{'
      const fail = (why: string) => {
        errors.push(`${file}:${lineAt(raw, offset)}: ${match} - ${why}`)
        return match
      }

      if (kind === 'v') {
        const value = source.values.get(key)
        if (!value) return fail(`no key "${key}" in ${CONTENT_DIR}/${VALUES_FILE}`)
        return value.kind === 'number'
          ? formatNumber(value.value, value.decimals, locale)
          : value.value
      }

      const labels = source.ui.get(lang)
      if (!labels) return fail(`no ${CONTENT_DIR}/${GAME_DIR}/${lang}.yaml`)
      const label = labels.get(key)
      if (label === undefined)
        return fail(`no key "${key}" in ${CONTENT_DIR}/${GAME_DIR}/${lang}.yaml`)
      return label
    },
  )

  if (errors.length > 0)
    throw new Error(`[values] unresolved placeholder(s):\n  ${errors.join('\n  ')}`)
  return result
}

// Every page compile and every index rebuild asks for the source, so it is kept
// until one of the files behind it changes on disk. A dev edit to values.yaml is
// then picked up by the next compile without a server restart.

let cached: { stamp: string; source: ValueSource } | null = null

function stampOf(paths: string[]): string {
  return paths.map((path) => (existsSync(path) ? statSync(path).mtimeMs : -1)).join('|')
}

/** Reads `values.yaml`, every `game/<lang>.yaml` and the locales for `langs`. */
export function loadValueSource(root: string, langs: string[]): ValueSource {
  const base = join(root, CONTENT_DIR)
  const valuesPath = join(base, VALUES_FILE)
  const uiPath = (lang: string) => join(base, GAME_DIR, `${lang}.yaml`)
  const stringsPath = (lang: string) => join(root, I18N_DIR, `${lang}.yaml`)
  const paths = [valuesPath, ...langs.flatMap((lang) => [uiPath(lang), stringsPath(lang)])]

  const stamp = `${langs.join()}#${stampOf(paths)}`
  if (cached?.stamp === stamp) return cached.source

  const source: ValueSource = {
    values: existsSync(valuesPath)
      ? parseValues(readFileSync(valuesPath, 'utf8'), `${CONTENT_DIR}/${VALUES_FILE}`)
      : new Map(),
    ui: new Map(),
    locales: new Map(),
  }

  for (const lang of langs) {
    if (existsSync(uiPath(lang)))
      source.ui.set(
        lang,
        parseUi(readFileSync(uiPath(lang), 'utf8'), `${CONTENT_DIR}/${GAME_DIR}/${lang}.yaml`),
      )

    const strings: unknown = existsSync(stringsPath(lang))
      ? parseYaml(readFileSync(stringsPath(lang), 'utf8'))
      : null
    const meta = (strings as { meta?: { locale?: unknown } } | null)?.meta
    source.locales.set(lang, typeof meta?.locale === 'string' ? meta.locale : lang)
  }

  cached = { stamp, source }
  return source
}

/** The files a page's output depends on besides itself, for dev-server invalidation. */
export function valueFiles(root: string, lang: string): string[] {
  return [
    join(root, CONTENT_DIR, VALUES_FILE),
    join(root, CONTENT_DIR, GAME_DIR, `${lang}.yaml`),
    join(root, I18N_DIR, `${lang}.yaml`),
  ]
}

/**
 * Substitutes placeholders in every content page before the MDX plugin compiles
 * it. Must sit ahead of MDX in the plugin list; both are `enforce: 'pre'`.
 */
export function values(langs: string[]): Plugin {
  let root = process.cwd()
  const contentRoot = () => `${join(root, CONTENT_DIR).replace(/\\/g, '/')}/`

  return {
    name: 'bh-values',
    enforce: 'pre',

    configResolved(config) {
      root = config.root
    },

    transform(code, id) {
      const path = id.replace(/\?.*$/, '').replace(/\\/g, '/')
      if (!path.endsWith('.md') || !path.startsWith(contentRoot())) return null

      const relPath = path.slice(contentRoot().length)
      const lang = relPath.split('/')[0] ?? ''
      if (!langs.includes(lang)) return null

      for (const file of valueFiles(root, lang)) this.addWatchFile(file)
      const result = substitute(
        code,
        `${CONTENT_DIR}/${relPath}`,
        lang,
        loadValueSource(root, langs),
      )
      return result === code ? null : { code: result, map: null }
    },
  }
}
