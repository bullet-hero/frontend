import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Plugin } from 'vite'
import { parse as parseYaml } from 'yaml'

import { parseValues, VALUES_FILE } from './values.ts'

/** Site strings live in the content repo, one file per language: `content/frontend/<lang>.yaml`. */
export const I18N_DIR = join('content', 'frontend')
export const DEFAULT_LANG = 'en'
export const I18N_MODULE = 'virtual:bh-i18n'
/** The site version's key in `content/values.yaml`, beside `version.gv` and `version.sv`. */
const VERSION_KEY = 'version.fv'
const VERSION = /^\d+\.\d+\.\d+$/
const TYPES_FILE = join('src', 'i18n', 'dict.generated.ts')
const NGINX_FILE = 'nginx.langs.conf'

type Tree = { [key: string]: string | Tree }
type Forms = Record<string, string>

const PLURAL_CATEGORIES = new Set(['zero', 'one', 'two', 'few', 'many', 'other'])
const PLACEHOLDER = /\{(\w+)\}/g

export type I18nData = {
  /** Every language with a strings file, the default one first. */
  langs: string[]
  /** Validated dictionaries; a key missing in a translation already carries the English string. */
  dicts: Record<string, Tree>
  /** The site version (`fv`), `version.fv` in `values.yaml`. */
  version: string
  errors: string[]
  warnings: string[]
}

// The language list is not configured anywhere: a language exists because its
// strings file exists. That is what lets a translator add a whole language from
// the open content repo, without a change to this closed one.

/** Language codes that have a strings file, the default language first. */
export function scanLangs(root: string): string[] {
  const dir = join(root, I18N_DIR)
  if (!existsSync(dir)) return []
  const langs = readdirSync(dir)
    .filter((name) => name.endsWith('.yaml'))
    .map((name) => name.slice(0, -'.yaml'.length))
  return langs.sort((a, b) =>
    a === DEFAULT_LANG ? -1 : b === DEFAULT_LANG ? 1 : a.localeCompare(b),
  )
}

function isTree(value: unknown): value is Tree {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** A `{ one, few, many, other }` map: a count-dependent string rather than a group of keys. */
export function isForms(value: unknown): value is Forms {
  if (!isTree(value)) return false
  const keys = Object.keys(value)
  return (
    keys.includes('other') &&
    keys.every((key) => PLURAL_CATEGORIES.has(key) && typeof value[key] === 'string')
  )
}

function placeholders(text: string): string[] {
  return [...new Set([...text.matchAll(PLACEHOLDER)].map((match) => match[1] ?? ''))].sort()
}

function localeOf(tree: Tree, lang: string): string {
  const meta = tree.meta
  return isTree(meta) && typeof meta.locale === 'string' ? meta.locale : lang
}

// English is the reference: its keys are the keys, its placeholders the
// placeholders. A translation may lag behind - a missing key falls back to the
// English string with a warning - but it may not invent a key or a placeholder
// the code does not know, because nothing would ever read it.

function merge(
  ref: Tree,
  own: Tree,
  path: string,
  lang: string,
  locale: string,
  out: I18nData,
): Tree {
  const result: Tree = {}

  for (const [key, refValue] of Object.entries(ref)) {
    const at = path ? `${path}.${key}` : key
    const value = own[key]

    if (value === undefined) {
      out.warnings.push(`${lang}: missing ${at}, the English string is used`)
      result[key] = refValue
    } else if (typeof refValue === 'string') {
      if (typeof value !== 'string') out.errors.push(`${lang}: ${at} must be a string`)
      else if (placeholders(value).join() !== placeholders(refValue).join())
        out.errors.push(`${lang}: ${at} must use {${placeholders(refValue).join('}, {')}}`)
      else result[key] = value
    } else if (isForms(refValue)) {
      if (!isForms(value)) {
        out.errors.push(`${lang}: ${at} must be plural forms (one / few / many / other)`)
        continue
      }
      const needed = new Intl.PluralRules(locale).resolvedOptions().pluralCategories
      const missing = needed.filter((category) => value[category] === undefined)
      if (missing.length > 0)
        out.errors.push(`${lang}: ${at} needs the forms ${missing.join(', ')}`)
      result[key] = value
    } else if (!isTree(value)) {
      out.errors.push(`${lang}: ${at} must be a group of keys`)
    } else {
      result[key] = merge(refValue, value, at, lang, locale, out)
    }
  }

  for (const key of Object.keys(own)) {
    if (!(key in ref))
      out.errors.push(`${lang}: ${path ? `${path}.` : ''}${key} is not a key in en.yaml`)
  }

  return result
}

/** Reads and validates every strings file. */
export function loadI18n(root: string): I18nData {
  const out: I18nData = {
    langs: scanLangs(root),
    dicts: {},
    version: '0.0.0',
    errors: [],
    warnings: [],
  }

  const valuesPath = join(root, 'content', VALUES_FILE)
  const version = existsSync(valuesPath)
    ? parseValues(readFileSync(valuesPath, 'utf8'), VALUES_FILE).get(VERSION_KEY)
    : undefined
  if (version?.kind === 'string' && VERSION.test(version.value)) out.version = version.value
  else
    out.errors.push(
      `${VALUES_FILE}: ${VERSION_KEY} must be a quoted major.minor.revision, like "1.0.0"`,
    )
  const parsed: Record<string, Tree> = {}

  for (const lang of out.langs) {
    const value: unknown = parseYaml(readFileSync(join(root, I18N_DIR, `${lang}.yaml`), 'utf8'))
    if (isTree(value)) parsed[lang] = value
    else out.errors.push(`${lang}.yaml must be a map of keys`)
  }

  const en = parsed[DEFAULT_LANG]
  if (!en) {
    out.errors.push(
      `${I18N_DIR}/${DEFAULT_LANG}.yaml is missing: English is the reference language`,
    )
    return out
  }

  out.dicts[DEFAULT_LANG] = merge(en, en, '', DEFAULT_LANG, localeOf(en, DEFAULT_LANG), out)
  for (const lang of out.langs) {
    const own = parsed[lang]
    if (lang === DEFAULT_LANG || !own) continue
    out.dicts[lang] = merge(en, own, '', lang, localeOf(own, lang), out)
  }

  return out
}

function typeOf(value: string | Tree, indent: string): string {
  if (typeof value === 'string') {
    const names = placeholders(value)
    if (names.length === 0) return 'string'
    return `(vars: { ${names.map((name) => `${name}: string | number`).join('; ')} }) => string`
  }
  if (isForms(value)) return '(count: number) => string'

  const inner = `${indent}  `
  const lines = Object.entries(value).map(([key, child]) => {
    const name = /^[A-Za-z_$][\w$]*$/.test(key) ? key : JSON.stringify(key)
    return `${inner}${name}: ${typeOf(child, inner)}`
  })
  return `{\n${lines.join('\n')}\n${indent}}`
}

/** The TypeScript module that types `Lang` and `Dict` from the English file. */
export function typesSource(data: I18nData): string {
  const en = data.dicts[DEFAULT_LANG] ?? {}
  return [
    `// Generated from ${I18N_DIR.replace(/\\/g, '/')}/*.yaml by plugins/i18n.ts. Do not edit.`,
    '',
    `export type Lang = ${data.langs.map((lang) => `'${lang}'`).join(' | ') || 'never'}`,
    '',
    `export type Dict = ${typeOf(en, '')}`,
    '',
  ].join('\n')
}

/** Language plus its likely script: `zh-TW` and `zh-Hant` are both `zh-Hant`, `zh` is `zh-Hans`. */
function written(tag: string): string | undefined {
  try {
    const { language, script } = new Intl.Locale(tag).maximize()
    return `${language}-${script}`
  } catch {
    return undefined
  }
}

const baseOf = (tag: string) => tag.toLowerCase().split('-')[0] ?? tag

const REGIONS = Array.from({ length: 26 * 26 }, (_, i) =>
  String.fromCharCode(65 + Math.floor(i / 26), 65 + (i % 26)),
)

// A language is told apart by its code, not configured: `zh-Hant.yaml` makes the
// site answer every header tag CLDR writes in Traditional script (zh-TW, zh-HK,
// zh-MO and the rest), found by maximizing `zh-<region>` for every region code.
// Same rule as `matchLang` in src/i18n - exact code, then same script, then same
// language - so nginx and the browser pick the same language for one header.

/** Header tags (lowercase) a language answers, most specific first; a bare base language last. */
export function headerTags(langs: string[]): { lang: string; tags: string[] }[] {
  const specific = langs
    .filter((lang) => lang.includes('-'))
    .map((lang) => {
      const base = baseOf(lang)
      const script = written(lang)
      const regions =
        script && script !== written(base)
          ? REGIONS.filter((region) => written(`${base}-${region}`) === script).map(
              (region) => `${base}-${region.toLowerCase()}`,
            )
          : []
      const scriptTag = script?.toLowerCase()
      return {
        lang,
        tags: [...new Set([lang.toLowerCase(), ...(scriptTag ? [scriptTag] : []), ...regions])],
      }
    })
  const plain = langs.filter((lang) => !lang.includes('-')).map((lang) => ({ lang, tags: [lang] }))
  // A language with only a regional or script variant still answers its bare base.
  const orphans = [...new Set(specific.map(({ lang }) => baseOf(lang)))]
    .filter((base) => !langs.includes(base))
    .map((base) => ({
      lang: specific.find(({ lang }) => baseOf(lang) === base)!.lang,
      tags: [base],
    }))
  return [...specific, ...plain, ...orphans]
}

/** nginx `map` blocks that resolve an unprefixed URL to a language, one arm per language. */
export function nginxSource(data: I18nData): string {
  const arms = headerTags(data.langs)
  const alt = (tags: string[]) => (tags.length === 1 ? tags[0] : `(${tags.join('|')})`)
  return [
    `# Generated from ${I18N_DIR.replace(/\\/g, '/')}/*.yaml by scripts/i18n.ts. Do not edit.`,
    '# The cookie the reader chose wins, otherwise Accept-Language, otherwise English.',
    '# Regex arms are tried in order: first the language the header starts with (the',
    "# reader's top choice), and only then one listed anywhere, so `zh-CN,ru;q=0.8` is",
    '# zh and `en-US,ru;q=0.5` is en. Within each group a script or region variant',
    '# (zh-Hant: zh-TW, zh-HK...) comes before its bare language.',
    'map $http_accept_language $bh_lang_from_header {',
    `    default ${DEFAULT_LANG};`,
    ...arms.map(({ lang, tags }) => `    ~*^\\s*${alt(tags)}\\b ${lang};`),
    ...arms
      .filter(({ lang }) => lang !== DEFAULT_LANG)
      .map(({ lang, tags }) => `    ~*(^|,)\\s*${alt(tags)}\\b ${lang};`),
    '}',
    '',
    'map $cookie_bh_lang $bh_lang {',
    '    default $bh_lang_from_header;',
    ...data.langs.map((lang) => `    ${lang} ${lang};`),
    '}',
    '',
    "# Language of the 404 shell: the address prefix when it has one, else the reader's.",
    'map $uri $bh_404_lang {',
    '    default $bh_lang;',
    ...data.langs.map((lang) => `    ~^/${lang}(/|$) ${lang};`),
    '}',
    '',
  ].join('\n')
}

function writeIfChanged(path: string, text: string) {
  if (existsSync(path) && readFileSync(path, 'utf8') === text) return
  writeFileSync(path, text)
}

function report(data: I18nData) {
  for (const warning of data.warnings) console.warn(`[i18n] ${warning}`)
  for (const error of data.errors) console.error(`[i18n] ${error}`)
}

/** Loads, reports and writes the generated types. Throws when a strings file is invalid. */
export function generateI18n(root: string, { nginx = false } = {}): I18nData {
  const data = loadI18n(root)
  report(data)
  if (data.errors.length > 0)
    throw new Error(`[i18n] ${data.errors.length} error(s) in ${I18N_DIR}`)
  writeIfChanged(join(root, TYPES_FILE), typesSource(data))
  if (nginx) writeIfChanged(join(root, NGINX_FILE), nginxSource(data))
  return data
}

/** Serves the validated dictionaries as `virtual:bh-i18n` and keeps the generated types current. */
export function i18n(): Plugin {
  let root = process.cwd()
  let data: I18nData | null = null

  const current = () => (data ??= generateI18n(root))

  return {
    name: 'bh-i18n',

    configResolved(config) {
      root = config.root
    },

    buildStart() {
      data = null
      current()
    },

    resolveId(id) {
      return id === I18N_MODULE ? `\0${id}` : null
    },

    load(id) {
      if (id !== `\0${I18N_MODULE}`) return null
      const { langs, dicts, version } = current()
      return [
        `export const LANGS = ${JSON.stringify(langs)}`,
        `export const DEFAULT_LANG = ${JSON.stringify(DEFAULT_LANG)}`,
        `export const VERSION = ${JSON.stringify(version)}`,
        `export const raw = ${JSON.stringify(dicts)}`,
      ].join('\n')
    },

    configureServer(server) {
      const onChange = (file: string) => {
        const normalized = file.replace(/\\/g, '/')
        const strings = normalized.includes('/content/frontend/') && normalized.endsWith('.yaml')
        if (!strings && !normalized.endsWith(`/content/${VALUES_FILE}`)) return

        const before = data?.langs.join()
        try {
          data = generateI18n(root)
        } catch {
          // Already reported line by line; the last valid strings stay in use.
          return
        }

        // A new or removed language changes the content scan and every route,
        // which are fixed when the plugins are constructed - only a restart
        // picks it up. A changed string just needs the module reloaded.
        if (data.langs.join() !== before) {
          void server.restart()
          return
        }
        const mod = server.moduleGraph.getModuleById(`\0${I18N_MODULE}`)
        if (mod) server.moduleGraph.invalidateModule(mod)
        server.environments.client.hot.send({ type: 'full-reload' })
      }

      server.watcher.on('add', onChange)
      server.watcher.on('unlink', onChange)
      server.watcher.on('change', onChange)
    },
  }
}
