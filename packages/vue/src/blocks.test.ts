// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import type { Block } from '@headless-ee/core'
import { compileTemplate } from 'vue/compiler-sfc'
import { Blocks, blockComponentName, blocksFromGlob, defineBlocks, HeadlessEE, inferFieldType, missingBlockHelp, nearMissBlockTypes, suggestTemplate } from './blocks'

const Card = defineComponent({
  props: { fields: { type: Object, required: true } },
  setup: (props) => () => h('article', { class: 'card' }, String(props.fields.card_title)),
})

const blocks: Block[] = [
  { id: 'b1', type: 'card', source: 'group', fields: { card_title: 'One' } },
  { id: 'b2', type: 'hero', source: 'group', fields: { hero_heading: 'Hi' } },
  { id: 'b3', type: 'card', source: 'group', fields: { card_title: 'Two' } },
]

describe('<Blocks>', () => {
  it('renders registered blocks in order with their fields', () => {
    const wrapper = mount(Blocks, { props: { blocks, registry: defineBlocks({ card: Card }), showMissing: false } })

    expect(wrapper.findAll('.card').map((c) => c.text())).toEqual(['One', 'Two'])
    expect(wrapper.find('[data-block-missing]').exists()).toBe(false)
  })

  it('shows a placeholder for missing components when enabled', () => {
    const wrapper = mount(Blocks, { props: { blocks, registry: { card: Card }, showMissing: true } })

    const missing = wrapper.find('[data-block-missing="hero"]')
    expect(missing.exists()).toBe(true)
    expect(missing.text()).toContain('hero/HeroBlock.vue')
    expect(missing.text()).toContain('as the `fields` prop: fields.hero_heading')
    expect(missing.text()).toContain('hero_heading: string | null')
    expect(missing.text()).toContain('Hi') // fields shown under "Fields this block receives"
  })

  it('uses the missing slot when provided', () => {
    const wrapper = mount(Blocks, {
      props: { blocks, registry: { card: Card } },
      slots: { missing: ({ block }: { block: Block }) => h('span', { class: 'custom' }, `todo:${block.type}`) },
    })

    expect(wrapper.find('.custom').text()).toBe('todo:hero')
  })

  it('takes showMissing from the plugin (so server and browser agree)', () => {
    const hidden = mount(Blocks, {
      props: { blocks },
      global: { plugins: [[HeadlessEE, { blocks: { card: Card }, showMissing: false }]] },
    })
    expect(hidden.find('[data-block-missing]').exists()).toBe(false)

    const shown = mount(Blocks, {
      props: { blocks },
      global: { plugins: [[HeadlessEE, { blocks: { card: Card }, showMissing: true }]] },
    })
    expect(shown.find('[data-block-missing="hero"]').exists()).toBe(true)
  })

  it('reads the registry from the HeadlessEE plugin', () => {
    const wrapper = mount(Blocks, {
      props: { blocks, showMissing: false },
      global: { plugins: [[HeadlessEE, { blocks: { card: Card } }]] },
    })

    expect(wrapper.findAll('.card')).toHaveLength(2)
  })
})

describe('missing block help', () => {
  it.each([
    ['gallery', 'GalleryBlock'],
    ['spec_table', 'SpecTableBlock'],
    ['call-to-action', 'CallToActionBlock'],
    ['3d_model', '_3dModelBlock'],
  ])('%s → %s', (type, name) => expect(blockComponentName(type)).toBe(name))

  it('lists types.ts before the component (the component imports it, and registers the block)', () => {
    const help = missingBlockHelp({ type: 'hero', source: 'group', fields: { hero_heading: 'Hi' } })
    expect(help.indexOf('1. <your blocks folder>/hero/types.ts')).toBeGreaterThan(-1)
    expect(help.indexOf('2. <your blocks folder>/hero/HeroBlock.vue')).toBeGreaterThan(help.indexOf('1. <your blocks folder>/hero/types.ts'))
    expect(help).toContain('this box disappears')
  })

  it('explains the folder, component and inferred types', () => {
    const help = missingBlockHelp({
      type: 'gallery',
      source: 'group',
      fields: { gallery_grid: [{ id: 1, fields: { gallery_image: { type: 'file', url: 'x' }, caption: 'Hi' } }] },
    })

    expect(help).toContain('"gallery" (EE field group)')
    expect(help).toContain('as the `fields` prop: fields.gallery_grid')
    expect(help).toContain('app/blocks/gallery/ in Nuxt')
    expect(help).toContain('<your blocks folder>/gallery/GalleryBlock.vue')
    expect(help).toContain('<div v-for="(row, i) in fields.gallery_grid" :key="row.id ?? i">')
    expect(help).toContain("import type { GalleryProps } from './types'")
    expect(help).toContain('<your blocks folder>/gallery/types.ts')
    expect(help).toContain("import type { BlockProps, File, GridRow } from '@headless-ee/core'")
    expect(help).toContain('gallery_image: File | null')
    expect(help).toContain('caption: string | null')
    expect(help).not.toContain('defineBlocks')
  })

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
    expect(suggestTemplate({ type: 'place', fields: { loc: { type: 'map_point', lat: 1, lng: 2 } } })).toContain(
      "<!-- loc: a 'map_point' value from a third-party fieldtype; render fields.loc here -->",
    )
  })

  it('describes single-field blocks', () => {
    expect(missingBlockHelp({ type: 'quote', source: 'field' })).toContain('(EE single field)')
  })
})

describe('blocksFromGlob', () => {
  it('uses the folder name as the block type', () => {
    const Hero = defineComponent({ render: () => null })
    const registry = blocksFromGlob({
      './blocks/card/CardBlock.vue': { default: Card },
      './blocks/spec_table/SpecTableBlock.vue': { default: Hero },
    })

    expect(Object.keys(registry).sort()).toEqual(['card', 'spec_table'])
    expect(registry.card).toBe(Card)
  })

  it('keeps the first component when a folder matches twice', () => {
    const Other = defineComponent({ render: () => null })
    const registry = blocksFromGlob({
      './blocks/card/CardBlock.vue': { default: Card },
      './blocks/card/OtherBlock.vue': { default: Other },
    })

    expect(registry.card).toBe(Card)
  })

  it('renders blocks registered from folders', () => {
    const wrapper = mount(Blocks, {
      props: { blocks, showMissing: false, registry: blocksFromGlob({ './card/CardBlock.vue': { default: Card } }) },
    })

    expect(wrapper.findAll('.card')).toHaveLength(2)
  })
})

describe('suggestTemplate', () => {
  const fields = {
    title: 'Hi',
    subtitle: 'There',
    body: { html: '<p>x</p>' },
    image: { type: 'file', url: '/a.jpg', description: 'A' },
    rows: [{ id: 1, fields: { label: 'L', photo: { type: 'file', url: '/b.jpg' } } }],
    related: [{ type: 'entry_ref', id: 2, title: 'B', path: '/b' }],
    people: [{ id: 1, screen_name: 'Jo' }],
    tags: ['a'],
    count: 3,
    'odd-name': 'x',
    empty: null,
  }

  it('renders each kind of field', () => {
    const t = suggestTemplate({ type: 'spec_table', fields })
    expect(t).toContain('<section class="spec-table-block">')
    expect(t).toContain('<p v-if="fields.title">{{ fields.title }}</p>')
    expect(t).not.toContain('<h2')
    expect(t).toContain('<p v-if="fields.subtitle">{{ fields.subtitle }}</p>')
    expect(t).toContain('<div v-if="fields.body" v-html="fields.body.html" />')
    expect(t).toContain(':src="fields.image.url"')
    expect(t).toContain(':src="row.fields.photo.url"')
    expect(t).toContain('<a :href="item.path ?? \'#\'">{{ item.title }}</a>')
    expect(t).toContain('{{ member.screen_name }}')
    expect(t).toContain('<li v-for="item in fields.tags" :key="item">')
    expect(t).toContain(`<p v-if="fields['odd-name']">{{ fields['odd-name'] }}</p>`)
    expect(t).toContain('<!-- empty: empty in this example; render fields.empty here -->')
  })

  it('produces a template Vue can compile', () => {
    const source = suggestTemplate({ type: 'x', fields }).replace(/^<template>\n|\n<\/template>$/g, '')
    const result = compileTemplate({ source, filename: 'XBlock.vue', id: 'x' })
    expect(result.errors).toEqual([])
  })
})

describe('near-miss folder names', () => {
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

  it('leads the help with the rename', () => {
    const help = missingBlockHelp({ type: 'faq_list', source: 'group', fields: {} }, ['hero', 'faq-list'])
    const lines = help.split('\n')
    expect(lines[2]).toBe('⚠ Found a "faq-list" folder, but this block\'s type is "faq_list". Folder names must match the EE short name exactly: rename faq-list/ to faq_list/.')
  })

  it('says nothing extra when no folder is close', () => {
    expect(missingBlockHelp({ type: 'faq_list', source: 'group' }, ['hero'])).not.toContain('⚠')
  })

  it('shows the rename in the rendered placeholder', () => {
    const FaqList = defineComponent({ render: () => null })
    const wrapper = mount(Blocks, {
      props: {
        blocks: [{ id: 'b9', type: 'faq_list', source: 'group', fields: {} }],
        registry: { 'faq-list': FaqList },
        showMissing: true,
      },
    })
    expect(wrapper.find('[data-block-missing="faq_list"]').text()).toContain('rename faq-list/ to faq_list/')
  })
})
