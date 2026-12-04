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

/**
 * Builds a registry from block folders, so adding a block is just adding a folder.
 * The **folder name is the EE block type** (field group or field short name):
 *
 *   blocks/card/CardBlock.vue          → block type "card"
 *   blocks/spec_table/SpecTableBlock.vue → block type "spec_table"
 *
 *   const blocks = blocksFromGlob(import.meta.glob('./blocks/*\/*Block.vue', { eager: true }))
 *
 * Use a pattern that matches one component per folder (e.g. *Block.vue); if a folder
 * matches more than one file, the first is used and a warning is logged.
 */
export function blocksFromGlob(modules: Record<string, unknown>): BlockRegistry {
  const registry: Record<string, Component> = {}

  for (const [path, mod] of Object.entries(modules)) {
    const parts = path.split('/')
    const type = parts[parts.length - 2]
    const component = ((mod as { default?: Component } | undefined)?.default ?? mod) as Component | undefined

    if (!type || type === '.' || !component) {
      continue
    }
    if (registry[type]) {
      console.warn(`Headless EE: more than one component for block type "${type}"; using the first. Ignoring ${path}`)
      continue
    }
    registry[type] = component
  }

  return registry as BlockRegistry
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
        return showMissing ? missingPlaceholder(block, Object.keys(registry)) : null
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

const IDENT = /^[A-Za-z_$][\w$]*$/

/**
 * Best-guess TypeScript for a field value, from what the API returned. Empty values
 * (null, []) can't be inferred and come back as `unknown` with a TODO.
 */
export function inferFieldType(value: unknown, used: Set<string>, depth = 0): string {
  const use = (t: string) => (used.add(t), t)

  if (value === null || value === undefined) return 'unknown /* empty here: set the type */'
  if (typeof value === 'string') return 'string | null'
  if (typeof value === 'number') return 'number | null'
  if (typeof value === 'boolean') return 'boolean'

  if (Array.isArray(value)) {
    if (value.length === 0) return 'unknown[] /* empty here: set the type */'
    const first = value[0] as Record<string, unknown>
    if (typeof first === 'string') return 'string[]'
    if (first && (first.type === 'entry' || first.type === 'entry_ref')) return `${use('Related')}[]`
    if (first && 'screen_name' in first && 'id' in first && !('fields' in first)) return `${use('MemberRef')}[]`
    if (first && 'fields' in first && 'id' in first && depth < 2) {
      return `${use('GridRow')}<${inferFieldsType(first.fields as Record<string, unknown>, used, depth + 1, '  ')}>[]`
    }
    return 'unknown[]'
  }

  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>
    if (typeof obj.html === 'string') return `${use('RichText')} | null`
    if (obj.type === 'file') return `${use('File')} | null`
    if (obj.type === 'unsupported') return use('Unsupported')
    if ('min' in obj && 'max' in obj) return `${use('Range')} | null`
    // A third-party fieldtype that maps itself, e.g. { type: 'map_point', lat, lng }
    if (typeof obj.type === 'string' && depth < 2) {
      const props = Object.entries(obj).map(([k, v]) => {
        const key = IDENT.test(k) ? k : JSON.stringify(k)
        return `${key}: ${k === 'type' ? JSON.stringify(v) : inferFieldType(v, used, depth + 1).replace(/ \| null$/, '')}`
      })
      return `{ ${props.join('; ')} } | null`
    }
  }

  return 'unknown'
}

function inferFieldsType(fields: Record<string, unknown>, used: Set<string>, depth: number, indent: string): string {
  const keys = Object.keys(fields ?? {})
  if (!keys.length) return 'Record<string, never>'
  const prop = (k: string) => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k))
  return `{\n${keys.map((k) => `${indent}  ${prop(k)}: ${inferFieldType(fields[k], used, depth)}`).join('\n')}\n${indent}}`
}

/** Suggested types.ts for a block, inferred from the fields it received. */
export function suggestTypes(block: Pick<Block, 'type' | 'fields'>): string {
  const name = blockComponentName(block.type).replace(/Block$/, '')
  const used = new Set<string>(['BlockProps'])
  const fields = inferFieldsType(block.fields as Record<string, unknown>, used, 0, '')

  return [
    `import type { ${[...used].sort().join(', ')} } from '@headless-ee/core'`,
    '',
    `export type ${name}Props = BlockProps<${fields}>`,
  ].join('\n')
}

/** `fields.title` or `fields['my-field']` (single quotes: it goes inside "…" attributes) */
function access(base: string, key: string): string {
  return IDENT.test(key) ? `${base}.${key}` : `${base}['${key.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}']`
}

/**
 * Starter markup for one field, from the value EE sent. `expr` is how to reach it
 * (e.g. `fields.hero_text` or `row.fields.caption`).
 */
function fieldMarkup(key: string, value: unknown, expr: string, indent: string, depth: number): string[] {
  if (value === null || value === undefined) {
    return [`${indent}<!-- ${key}: empty in this example; render ${expr} here -->`]
  }
  if (typeof value === 'string') {
    // Plain text has no context (heading? label? caption?), so always a <p>; pick the tag yourself
    return [`${indent}<p v-if="${expr}">{{ ${expr} }}</p>`]
  }
  if (typeof value === 'number') {
    return [`${indent}<p v-if="${expr} !== null">{{ ${expr} }}</p>`]
  }
  if (typeof value === 'boolean') {
    return [`${indent}<p v-if="${expr}">${key}</p>`]
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      return [`${indent}<!-- ${key}: an empty list in this example; loop over ${expr} here -->`]
    }
    const first = value[0] as Record<string, unknown>
    if (typeof first === 'string') {
      return [`${indent}<ul v-if="${expr}.length">`, `${indent}  <li v-for="item in ${expr}" :key="item">{{ item }}</li>`, `${indent}</ul>`]
    }
    if (first && (first.type === 'entry' || first.type === 'entry_ref')) {
      return [
        `${indent}<ul v-if="${expr}.length">`,
        `${indent}  <li v-for="item in ${expr}" :key="item.id ?? item.url_title">`,
        `${indent}    <a :href="item.path ?? '#'">{{ item.title }}</a>`,
        `${indent}  </li>`,
        `${indent}</ul>`,
      ]
    }
    if (first && 'screen_name' in first && !('fields' in first)) {
      return [`${indent}<ul v-if="${expr}.length">`, `${indent}  <li v-for="member in ${expr}" :key="member.id">{{ member.screen_name }}</li>`, `${indent}</ul>`]
    }
    if (first && 'fields' in first && depth < 2) {
      const inner: string[] = []
      for (const [k, v] of Object.entries((first.fields ?? {}) as Record<string, unknown>)) {
        inner.push(...fieldMarkup(k, v, access('row.fields', k), indent + '  ', depth + 1))
      }
      return [
        `${indent}<!-- ${key}: a Grid, one item per row -->`,
        `${indent}<div v-for="(row, i) in ${expr}" :key="row.id ?? i">`,
        ...inner,
        `${indent}</div>`,
      ]
    }
    return [`${indent}<!-- ${key}: render ${expr} here -->`]
  }

  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>
    if (typeof obj.html === 'string') {
      return [`${indent}<div v-if="${expr}" v-html="${expr}.html" />`]
    }
    if (obj.type !== 'file' && obj.type !== 'unsupported' && typeof obj.type === 'string') {
      return [`${indent}<!-- ${key}: a '${obj.type}' value from a third-party fieldtype; render ${expr} here -->`]
    }
    if (obj.type === 'file') {
      return [
        `${indent}<img`,
        `${indent}  v-if="${expr}"`,
        `${indent}  :src="${expr}.url"`,
        `${indent}  :alt="${expr}.description ?? ''"`,
        `${indent}  :width="${expr}.width ?? undefined"`,
        `${indent}  :height="${expr}.height ?? undefined"`,
        `${indent}>`,
      ]
    }
  }

  return [`${indent}<!-- ${key}: render ${expr} here -->`]
}

/** Starter <template> for a block, rendering each field it received. */
export function suggestTemplate(block: Pick<Block, 'type' | 'fields'>): string {
  const lines: string[] = []
  for (const [key, value] of Object.entries((block.fields ?? {}) as Record<string, unknown>)) {
    lines.push(...fieldMarkup(key, value, access('fields', key), '    ', 0))
  }
  const cls = `${block.type.replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase()}-block`

  return ['<template>', `  <section class="${cls}">`, ...lines, '  </section>', '</template>'].join('\n')
}

/** Step-by-step fix for a block type without a component (shown in development). */
/** "FAQ-List", "faq_list", "faqList" → "faqlist" (for spotting near-miss folder names) */
function looseName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '')
}

/**
 * Registered block types that are almost `type`: same letters and digits, ignoring case,
 * dashes and underscores (and a trailing "Block"), e.g. a "faq-list" folder for "faq_list".
 */
export function nearMissBlockTypes(type: string, registered: string[]): string[] {
  const target = looseName(type)
  return registered.filter((key) => key !== type && [looseName(key), looseName(key).replace(/block$/, '')].includes(target))
}

export function missingBlockHelp(
  block: Pick<Block, 'type' | 'source'> & { fields?: unknown },
  registered: string[] = [],
): string {
  const nearMisses = nearMissBlockTypes(block.type, registered)
  const component = blockComponentName(block.type)
  const name = component.replace(/Block$/, '')
  const kind = block.source === 'field' ? 'single field' : 'field group'
  const folder = `<your blocks folder>/${block.type}`
  const fields = (block.fields ?? {}) as Block['fields']
  const fieldList = Object.keys(fields as Record<string, unknown>).map((k) => access('fields', k)).join(', ')
  const types = suggestTypes({ type: block.type, fields })
  const template = suggestTemplate({ type: block.type, fields })
  const pad = (text: string) => text.split('\n').map((l) => (l ? '     ' + l : l))

  // A folder that's nearly right is the likely cause: say that first
  const rename = nearMisses.map(
    (key) => `⚠ Found a "${key}" folder, but this block's type is "${block.type}". Folder names must match the EE short name exactly: rename ${key}/ to ${block.type}/.`,
  )

  return [
    `Headless EE: no component for block type "${block.type}" (EE ${kind}).`,
    ...(rename.length ? ['', ...rename] : []),
    '',
    `Your component receives this block's data as the \`fields\` prop${fieldList ? `: ${fieldList}` : ''}.`,
    `Create a "${block.type}" folder in your blocks folder (e.g. app/blocks/${block.type}/ in Nuxt) with two files, in this order.`,
    'Copy both first: saving the component registers the block and this box disappears.',
    '',
    `1. ${folder}/types.ts (inferred from this block's data, check it):`,
    ...pad(types),
    '',
    `2. ${folder}/${component}.vue (a starter that renders every field; style it as you like):`,
    '     <script setup lang="ts">',
    `     import type { ${name}Props } from './types'`,
    `     defineProps<${name}Props>()`,
    '     </script>',
    '',
    ...pad(template),
  ].join('\n')
}

const warned = new Set<string>()

function missingPlaceholder(block: Block, registered: string[]): VNode {
  const help = missingBlockHelp(block, registered)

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
