import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { headerTags } from './i18n.ts'

const pick = (langs: string[], tag: string) =>
  headerTags(langs).find(({ tags }) => tags.some((t) => tag.toLowerCase().startsWith(t)))?.lang

describe('headerTags', () => {
  it('sends Traditional-script regions to zh-Hant, the rest to zh', () => {
    const langs = ['en', 'ru', 'zh', 'zh-Hant']
    for (const tag of ['zh-TW', 'zh-HK', 'zh-MO', 'zh-Hant', 'zh-Hant-TW'])
      assert.equal(pick(langs, tag), 'zh-Hant', tag)
    for (const tag of ['zh', 'zh-CN', 'zh-SG', 'zh-Hans']) assert.equal(pick(langs, tag), 'zh', tag)
  })

  it('lets a lone variant answer its bare language', () => {
    assert.equal(pick(['en', 'zh-Hant'], 'zh-CN'), 'zh-Hant')
  })

  it('puts variants before the bare language', () => {
    const order = headerTags(['en', 'zh', 'zh-Hant']).map(({ lang }) => lang)
    assert.ok(order.indexOf('zh-Hant') < order.indexOf('zh'))
  })
})
