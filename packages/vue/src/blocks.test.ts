// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import type { Block } from '@headless-ee/core'
import { Blocks, blockComponentName, defineBlocks, HeadlessEE, missingBlockHelp } from './blocks'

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
    expect(missing.text()).toContain('components/blocks/HeroBlock.vue')
    expect(missing.text()).toContain('hero: HeroBlock,')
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

  it('spells out codegen, the component and the registry line', () => {
    const help = missingBlockHelp({ type: 'gallery', source: 'group' })

    expect(help).toContain('"gallery" (EE field group)')
    expect(help).toContain('npx headless-ee codegen')
    expect(help).toContain("import type { GalleryBlock } from '~~/types/headless-ee'")
    expect(help).toContain("defineProps<{ fields: GalleryBlock['fields'] }>()")
    expect(help).toContain('gallery: GalleryBlock,')
  })

  it('quotes registry keys that are not valid identifiers', () => {
    expect(missingBlockHelp({ type: 'call-to-action', source: 'field' })).toContain('"call-to-action": CallToActionBlock,')
    expect(missingBlockHelp({ type: 'quote', source: 'field' })).toContain('(EE single field)')
  })
})
