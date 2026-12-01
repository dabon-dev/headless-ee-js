import {
  defineComponent,
  h,
  inject,
  type App,
  type Component,
  type InjectionKey,
  type PropType,
  type VNode,
} from 'vue'
import type { Block } from '@headless-ee/core'

/** A component that renders one block. It receives the block's `fields` as a prop. */
export type BlockComponent<TBlock extends Block = Block> = Component<{ fields: TBlock['fields'] }>

/** A map of block type name → block type, e.g. the generated `BlockTypes` interface. */
export type BlockMap<T> = { [K in keyof T]: Block }

/** Block type name → component. Every key is optional; missing types use the fallback. */
export type BlockRegistry<TBlocks extends BlockMap<TBlocks> = Record<string, Block>> = {
  [K in keyof TBlocks]?: BlockComponent<TBlocks[K]>
}

/**
 * Defines a typed block registry. Pass the generated `BlockTypes` map so a misspelled
 * block name, or a component whose `fields` prop doesn't match, fails type-checking:
 *
 *   import type { BlockTypes } from './types/headless-ee'
 *   export const blocks = defineBlocks<BlockTypes>({ card: CardBlock, hero: HeroBlock })
 */
export function defineBlocks<TBlocks extends BlockMap<TBlocks> = Record<string, Block>>(
  registry: BlockRegistry<TBlocks>,
): BlockRegistry<TBlocks> {
  return registry
}

export const registryKey: InjectionKey<BlockRegistry> = Symbol('headless-ee:blocks')

export const showMissingKey: InjectionKey<boolean> = Symbol('headless-ee:show-missing')

export interface HeadlessEEPluginOptions {
  blocks: BlockRegistry<any>
  /**
   * Show the "no component for this block" placeholder. Pass your framework's dev flag
   * (Nuxt: `import.meta.dev`, Vite: `import.meta.env.DEV`) so server and browser agree.
   * Without it the package guesses, which can differ between server and browser.
   */
  showMissing?: boolean
}

/** App-wide registry, so `<Blocks>` doesn't need a `registry` prop everywhere. */
export const HeadlessEE = {
  install(app: App, options: HeadlessEEPluginOptions) {
    app.provide(registryKey, options.blocks as BlockRegistry)
    if (typeof options.showMissing === 'boolean') {
      app.provide(showMissingKey, options.showMissing)
    }
  },
}

const isDev = (): boolean => {
  const meta = import.meta as ImportMeta & { env?: { DEV?: boolean } }
  if (typeof meta.env?.DEV === 'boolean') return meta.env.DEV
  const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process
  return proc?.env?.NODE_ENV !== 'production'
}

/**
 * Renders a list of Fluid blocks with the components in the registry.
 *
 *   <Blocks :blocks="entry.fields.page_builder" />
 *
 * Blocks without a component render the `missing` slot if given; otherwise a visible
 * placeholder in development and nothing in production.
 */
export const Blocks = defineComponent({
  name: 'Blocks',
  props: {
    blocks: { type: Array as PropType<readonly Block[]>, required: true },
    /** Overrides the registry installed with the HeadlessEE plugin. */
    registry: { type: Object as PropType<BlockRegistry<any>>, default: undefined },
    /** Show placeholders for missing components. Defaults to true in development. */
    showMissing: { type: Boolean, default: undefined },
  },
  setup(props, { slots }) {
    const injected = inject(registryKey, undefined)
    const injectedShowMissing = inject(showMissingKey, undefined)

    return () => {
      const registry = (props.registry ?? injected ?? {}) as BlockRegistry
      // Prop, then plugin option, then a best guess (only reliable on the server)
      const showMissing = props.showMissing ?? injectedShowMissing ?? isDev()

      return props.blocks.map((block): VNode | null => {
        const component = registry[block.type] as Component | undefined

        if (component) {
          return h(component, { key: block.id, fields: block.fields })
        }
        if (slots.missing) {
          return h('div', { key: block.id, 'data-block-missing': block.type }, slots.missing({ block }))
        }
        return showMissing ? missingPlaceholder(block) : null
      })
    }
  },
})

/** "spec_table" → "SpecTable" (matches the names codegen generates) */
export function blockComponentName(type: string): string {
  const name = type
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((p) => p[0].toUpperCase() + p.slice(1))
    .join('')
  return (/^[0-9]/.test(name) ? `_${name}` : name) + 'Block'
}

/** Step-by-step fix for a block type without a component (shown in development). */
export function missingBlockHelp(block: Pick<Block, 'type' | 'source'>): string {
  const name = blockComponentName(block.type)
  const kind = block.source === 'field' ? 'single field' : 'field group'

  return [
    `Headless EE: no component for block type "${block.type}" (EE ${kind}).`,
    '',
    `1. Update your types if ${name} doesn't exist yet:`,
    '     npx headless-ee codegen',
    `2. Create a component, e.g. components/blocks/${name}.vue:`,
    "     <script setup lang=\"ts\">",
    `     import type { ${name} } from '~~/types/headless-ee'`,
    `     defineProps<{ fields: ${name}['fields'] }>()`,
    '     </script>',
    '3. Add it to your block registry (defineBlocks):',
    `     ${/^[A-Za-z_$][\w$]*$/.test(block.type) ? block.type : JSON.stringify(block.type)}: ${name},`,
  ].join('\n')
}

const warned = new Set<string>()

function missingPlaceholder(block: Block): VNode {
  const help = missingBlockHelp(block)

  // Once per type, so it's noticed even if the placeholder is off-screen
  if (!warned.has(block.type)) {
    warned.add(block.type)
    console.warn(help)
  }

  return h(
    'div',
    {
      key: block.id,
      'data-block-missing': block.type,
      style: 'border:2px dashed #d33;color:#a00;padding:1rem;margin:1rem 0;font:14px/1.4 system-ui,sans-serif',
    },
    [
      h('pre', { style: 'margin:0;white-space:pre-wrap;font:inherit' }, help),
      h('details', { style: 'margin-top:.75rem' }, [
        h('summary', { style: 'cursor:pointer' }, 'Fields this block receives'),
        h('pre', { style: 'font-size:12px;white-space:pre-wrap;margin:.5rem 0 0' }, JSON.stringify(block.fields, null, 2)),
      ]),
    ],
  )
}
