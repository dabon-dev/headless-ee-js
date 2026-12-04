import { describe, expect, it } from 'vitest'
import { blockComponentName, blockTypeFromPath, inferFieldType, nearMissBlockTypes, suggestTypes } from './blocks'

describe('blockComponentName', () => {
  it.each([
    ['gallery', 'GalleryBlock'],
    ['spec_table', 'SpecTableBlock'],
    ['call-to-action', 'CallToActionBlock'],
    ['3d_model', '_3dModelBlock'],
  ])('%s → %s', (type, name) => expect(blockComponentName(type)).toBe(name))
})

describe('blockTypeFromPath', () => {
  it.each([
    ['./blocks/spec_table/SpecTableBlock.vue', 'spec_table'],
    ['./card/CardBlock.tsx', 'card'],
    ['/app/blocks/hero/HeroBlock.svelte', 'hero'],
    ['./HeroBlock.vue', null],
    ['HeroBlock.vue', null],
  ])('%s → %s', (path, type) => expect(blockTypeFromPath(path)).toBe(type))
})

describe('nearMissBlockTypes', () => {
  it.each([
    ['faq_list', ['faq-list'], ['faq-list']],
    ['faq_list', ['FaqList', 'hero'], ['FaqList']],
    ['faq_list', ['faqList'], ['faqList']],
    ['faq_list', ['FaqListBlock'], ['FaqListBlock']],
    ['faq_list', ['faq', 'list', 'faq_lists'], []],
    ['hero', ['hero'], []], // an exact match isn't a near miss
  ])('%s with %j → %j', (type, registered, expected) => {
    expect(nearMissBlockTypes(type, registered)).toEqual(expected)
  })
})

describe('inferFieldType', () => {
  it('infers field types from values', () => {
    const used = new Set<string>()
    expect(inferFieldType('x', used)).toBe('string | null')
    expect(inferFieldType({ html: '<p/>' }, used)).toBe('RichText | null')
    expect(inferFieldType([{ type: 'entry_ref', id: 1 }], used)).toBe('Related[]')
    expect(inferFieldType([{ id: 1, screen_name: 'a' }], used)).toBe('MemberRef[]')
    expect(inferFieldType(['a'], used)).toBe('string[]')
    expect(inferFieldType(true, used)).toBe('boolean')
    expect(inferFieldType(null, used)).toContain('unknown')
    expect([...used].sort()).toEqual(['MemberRef', 'Related', 'RichText'])
  })

  it('infers the shape of values from third-party fieldtypes that map themselves', () => {
    const used = new Set<string>()
    expect(inferFieldType({ type: 'map_point', lat: 51.5, lng: -0.12 }, used)).toBe('{ type: "map_point"; lat: number; lng: number } | null')
    expect(inferFieldType({ type: 'unsupported', fieldtype: 'x', raw: 'y' }, used)).toBe('Unsupported')
  })
})

describe('suggestTypes', () => {
  it('writes a types.ts importing only what it uses', () => {
    const out = suggestTypes({ type: 'gallery', fields: { title: 'x', body: { html: '<p/>' } } })
    expect(out).toContain("import type { BlockProps, RichText } from '@dabon-dev/headless-ee-core'")
    expect(out).toContain('export type GalleryProps = BlockProps<{')
    expect(out).toContain('body: RichText | null')
  })
})
