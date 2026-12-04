import type { Block } from './types'

/*
 * Framework-neutral helpers for block components: naming, folder → block type, and the
 * suggested types.ts shown by each framework's "no component for this block" placeholder.
 */

/** "spec_table" → "SpecTable" (matches the names codegen generates) */
export function blockComponentName(type: string): string {
  const name = type
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((p) => p[0].toUpperCase() + p.slice(1))
    .join('')
  return (/^[0-9]/.test(name) ? `_${name}` : name) + 'Block'
}

/**
 * The EE block type for a component file, from its folder name:
 *   ./blocks/spec_table/SpecTableBlock.vue → "spec_table"
 * The folder name must be the EE short name exactly. Works for any file type (.vue, .tsx…).
 */
export function blockTypeFromPath(path: string): string | null {
  const parts = path.split('/')
  const type = parts[parts.length - 2]
  return type && type !== '.' && type !== '..' ? type : null
}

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
    `import type { ${[...used].sort().join(', ')} } from '@dabon-dev/headless-ee-core'`,
    '',
    `export type ${name}Props = BlockProps<${fields}>`,
  ].join('\n')
}
