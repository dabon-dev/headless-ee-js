// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import type { Block } from '@headless-ee/core'
import { Blocks, defineBlocks, HeadlessEE } from './blocks'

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
    expect(missing.text()).toContain('hero')
    expect(missing.text()).toContain('Hi')
  })

  it('uses the missing slot when provided', () => {
    const wrapper = mount(Blocks, {
      props: { blocks, registry: { card: Card } },
      slots: { missing: ({ block }: { block: Block }) => h('span', { class: 'custom' }, `todo:${block.type}`) },
    })

    expect(wrapper.find('.custom').text()).toBe('todo:hero')
  })

  it('reads the registry from the HeadlessEE plugin', () => {
    const wrapper = mount(Blocks, {
      props: { blocks, showMissing: false },
      global: { plugins: [[HeadlessEE, { blocks: { card: Card } }]] },
    })

    expect(wrapper.findAll('.card')).toHaveLength(2)
  })
})
