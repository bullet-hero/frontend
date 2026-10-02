import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { Root } from 'mdast'
import remarkFrontmatter from 'remark-frontmatter'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import { unified } from 'unified'
import { visit } from 'unist-util-visit'
import { parse as parseYaml } from 'yaml'

import {
  formatNumber,
  parseUi,
  parseValues,
  plainUiText,
  substitute,
  type ValueSource,
} from './values.ts'

const VALUES = `# Values the docs show.
version.gv: "1.1.0"
version.mg: 2
avatar.move-speed: 15
avatar.dash-time: 0.15
avatar.dash-distance: 7.5
big.count: 12345
`

const UI: Record<string, string> = {
  en: `settings_title: "Settings"
hint_dash: "<b>Dash</b> with <color=#E8B04B>Space</color>"
hint_link: "Open <link=\\"hint_editor\\">the editor</link>"
hint_lines: "First\\nsecond"
hint_block: |-
  <b>The whole level at once.</b>

  Every   object is a bar.
`,
  ru: `settings_title: "Настройки"
hint_dash: "<b>Рывок</b> на <color=#E8B04B>Пробел</color>"
`,
  zh: `settings_title: "设置"
hint_dash: "<b>冲刺</b>：<color=#E8B04B>空格</color>"
`,
}

const source: ValueSource = {
  values: parseValues(VALUES),
  ui: new Map(Object.entries(UI).map(([lang, text]) => [lang, parseUi(text, `${lang}.yaml`)])),
  locales: new Map([
    ['en', 'en-US'],
    ['ru', 'ru-RU'],
    ['zh', 'zh-CN'],
  ]),
}

const sub = (raw: string, lang = 'en') => substitute(raw, `content/${lang}/page.md`, lang, source)

function parse(markdown: string): Root {
  const processor = unified().use(remarkParse).use(remarkFrontmatter).use(remarkGfm)
  return processor.runSync(processor.parse(markdown)) as Root
}

/** Every `[type, value]` pair of literal nodes, in document order. */
function literals(tree: Root): [string, string][] {
  const out: [string, string][] = []
  visit(tree, (node) => {
    if ('value' in node && typeof node.value === 'string') out.push([node.type, node.value])
  })
  return out
}

describe('number formatting', () => {
  it('uses the locale decimal mark', () => {
    assert.equal(sub('{{v:avatar.dash-time}}', 'en'), '0.15')
    assert.equal(sub('{{v:avatar.dash-time}}', 'ru'), '0,15')
    assert.equal(sub('{{v:avatar.dash-time}}', 'zh'), '0.15')
  })

  it('keeps the source decimals, no more and no fewer', () => {
    assert.equal(sub('{{v:avatar.dash-distance}}', 'en'), '7.5')
    assert.equal(sub('{{v:avatar.dash-distance}}', 'ru'), '7,5')
    assert.equal(sub('{{v:avatar.move-speed}}', 'ru'), '15')
    assert.equal(formatNumber(0.1, 2, 'en-US'), '0.10')
  })

  it('groups thousands only from 10 000', () => {
    assert.equal(formatNumber(9999, 0, 'en-US'), '9999')
    assert.equal(formatNumber(9999, 0, 'ru-RU'), '9999')
    assert.equal(sub('{{v:big.count}}', 'en'), '12,345')
    assert.equal(sub('{{v:big.count}}', 'ru'), '12 345')
  })
})

describe('values.yaml', () => {
  it('inserts a quoted string as is, in every language', () => {
    for (const lang of ['en', 'ru', 'zh']) assert.equal(sub('gv{{v:version.gv}}', lang), 'gv1.1.0')
  })

  it('rejects an unquoted value that is not a number', () => {
    assert.throws(() => parseValues('version.gv: 1.1.0\n'), /must be a number or a quoted string/)
    assert.throws(() => parseValues('flag: true\n'), /must be a number or a quoted string/)
    assert.throws(() => parseValues('group:\n  key: 1\n'), /must be a single value/)
  })
})

describe('UI labels', () => {
  it('strip rich-text tags down to their text', () => {
    assert.equal(sub('{{ui:hint_dash}}'), 'Dash with Space')
    assert.equal(sub('{{ui:hint_link}}'), 'Open the editor')
    assert.equal(sub('{{ui:hint_dash}}', 'ru'), 'Рывок на Пробел')
  })

  it('turn line breaks into single spaces', () => {
    assert.equal(sub('{{ui:hint_lines}}'), 'First second')
    assert.equal(sub('{{ui:hint_block}}'), 'The whole level at once. Every object is a bar.')
  })

  it('keep a <noparse> body verbatim', () => {
    assert.equal(plainUiText('<b>Use</b> <noparse><b></noparse> tags'), 'Use <b> tags')
  })

  it('come from the page language', () => {
    assert.equal(sub('{{ui:settings_title}}', 'en'), 'Settings')
    assert.equal(sub('{{ui:settings_title}}', 'ru'), 'Настройки')
    assert.equal(sub('{{ui:settings_title}}', 'zh'), '设置')
  })
})

describe('escaping and pass-through', () => {
  it('turns \\{{ into a literal {{ with no substitution', () => {
    assert.equal(
      sub('Write \\{{v:avatar.move-speed}} for {{v:avatar.move-speed}}'),
      'Write {{v:avatar.move-speed}} for 15',
    )
  })

  it('leaves a page without placeholders byte for byte', () => {
    const page = '---\ntitle: A\n---\n\n# A {b} {{c}} {{ x:y }}\n\n```\n{{mustache}}\n```\n'
    assert.equal(sub(page), page)
  })
})

describe('errors', () => {
  it('name the file, line and key of an unknown value', () => {
    assert.throws(
      () => substitute('line one\n\nsee {{v:avatar.nope}}\n', 'content/en/docs/x.md', 'en', source),
      (error: Error) =>
        error.message.includes('content/en/docs/x.md:3: {{v:avatar.nope}}') &&
        error.message.includes('no key "avatar.nope"'),
    )
  })

  it('fail a ui key missing from the page language, with no English fallback', () => {
    assert.throws(
      () => substitute('# T\n{{ui:hint_lines}}', 'content/ru/docs/x.md', 'ru', source),
      /content\/ru\/docs\/x\.md:2: \{\{ui:hint_lines\}\} - no key "hint_lines" in content\/game\/ru\.yaml/,
    )
  })

  it('report a malformed key instead of passing it through', () => {
    assert.throws(() => sub('{{v: avatar.move-speed}}'), /no key " avatar.move-speed"/)
    assert.throws(() => sub('{{ui:}}'), /no key ""/)
  })

  it('list every bad placeholder of a page at once', () => {
    assert.throws(
      () => sub('{{v:a}}\n{{v:b}}'),
      (error: Error) => /:1: .*\n.*:2: /.test(error.message),
    )
  })
})

// The fixture page: one source text, rendered for each language the way the
// site does it - substitute first, then the same remark chain as the index.
const PAGE = `---
title: Dash in {{v:version.gv}}
---

# {{ui:settings_title}} at {{v:avatar.dash-time}} s

Speed is {{v:avatar.move-speed}}, press \`{{ui:settings_title}}\`.

| Value | Seconds |
|---|---|
| {{ui:hint_dash}} | {{v:avatar.dash-time}} |

> [!NOTE] {{ui:settings_title}}
> Distance {{v:avatar.dash-distance}}

[{{ui:settings_title}}](/docs/editor)

\`\`\`yaml
dash: {{v:avatar.dash-time}}
\`\`\`
`

const EXPECTED: Record<string, { settings: string; time: string; dash: string; distance: string }> =
  {
    en: { settings: 'Settings', time: '0.15', dash: 'Dash with Space', distance: '7.5' },
    ru: { settings: 'Настройки', time: '0,15', dash: 'Рывок на Пробел', distance: '7,5' },
    zh: { settings: '设置', time: '0.15', dash: '冲刺：空格', distance: '7.5' },
  }

describe('fixture page', () => {
  for (const [lang, want] of Object.entries(EXPECTED)) {
    it(`renders in ${lang}`, () => {
      const tree = parse(sub(PAGE, lang))
      const nodes = literals(tree)

      const yaml = nodes.find(([type]) => type === 'yaml')?.[1] ?? ''
      assert.deepEqual(parseYaml(yaml), { title: 'Dash in 1.1.0' })

      const heading = tree.children.find((node) => node.type === 'heading')
      assert.deepEqual(heading && literals({ type: 'root', children: [heading] }), [
        ['text', `${want.settings} at ${want.time} s`],
      ])

      assert.ok(nodes.some(([type, value]) => type === 'inlineCode' && value === want.settings))
      assert.ok(nodes.some(([type, value]) => type === 'code' && value === `dash: ${want.time}`))

      const table = tree.children.find((node) => node.type === 'table')
      assert.deepEqual(table && literals({ type: 'root', children: [table] }), [
        ['text', 'Value'],
        ['text', 'Seconds'],
        ['text', want.dash],
        ['text', want.time],
      ])

      const quote = tree.children.find((node) => node.type === 'blockquote')
      assert.deepEqual(quote && literals({ type: 'root', children: [quote] }), [
        ['text', `[!NOTE] ${want.settings}\nDistance ${want.distance}`],
      ])

      let link = ''
      visit(tree, 'link', (node) => {
        link = literals({ type: 'root', children: [node] })[0]?.[1] ?? ''
      })
      assert.equal(link, want.settings)

      assert.ok(!nodes.some(([, value]) => value.includes('{{')), 'no placeholder survives')
    })
  }
})
