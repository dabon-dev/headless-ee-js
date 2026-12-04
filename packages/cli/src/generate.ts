import type { Schema, SchemaFieldDef } from '@dabon-dev/headless-ee-core'

/**
 * Turns a Headless EE schema (GET /schema) into TypeScript source.
 *
 * Output (for a site with a "pages" channel and a "card" field group):
 *   export interface CardBlock extends Block<'card', { card_title: string | null; ... }, 'group'> {}
 *   export type PageBuilderBlock = HeroBlock | CardBlock | QuoteBlock
 *   export interface PagesEntry extends Entry<'pages', { summary: string | null; page_builder: PageBuilderBlock[] }> {}
 *   export type AnyEntry = PagesEntry
 *   export interface ChannelEntries { pages: PagesEntry }
 */
export function generateTypes(schema: Schema): string {
  return new Generator(schema).run()
}

const TEXT = ['text', 'textarea', 'email_address', 'url', 'colorpicker']

class Generator {
  private readonly blocks = new Map<string, string>() // block type name -> declaration
  private readonly rows = new Map<string, string>() // grid row type name -> declaration
  private readonly used = new Set<string>() // core types referenced
  private readonly unions = new Map<string, string[]>() // Fluid field union name -> block names

  constructor(private readonly schema: Schema) {}

  run(): string {
    const entries = this.schema.channels.map((channel) => {
      const name = `${pascal(channel.name)}Entry`
      const fields = this.fieldsObject(channel.fields)
      this.used.add('Entry')
      return `export interface ${name} extends Entry<'${channel.name}', ${fields}> {}`
    })

    const entryNames = this.schema.channels.map((c) => `${pascal(c.name)}Entry`)
    const channelMap = this.schema.channels.map((c) => `  ${c.name}: ${pascal(c.name)}Entry`)

    const blockNames = [...this.blocks.keys()]

    const sections = [
      header(this.schema, [...this.used].sort()),
      section('Blocks', [...this.blocks.values()]),
      section('Fluid fields', this.unionDeclarations()),
      blockNames.length ? `/** Every block type on the site. */\nexport type AnyBlock = ${blockNames.join(' | ')}` : '',
      blockNames.length
        ? `/** Block type name → block, e.g. for a component registry. */\nexport interface BlockTypes {\n${blockNames
            .map((n) => `  ${this.blockTypeOf(n)}: ${n}`)
            .join('\n')}\n}`
        : '',
      section('Grid rows', [...this.rows.values()]),
      section('Entries', entries),
      entryNames.length
        ? `/** Every channel's entry type. */\nexport type AnyEntry = ${entryNames.join(' | ')}`
        : 'export type AnyEntry = never',
      `/** Channel name → entry type. */\nexport interface ChannelEntries {\n${channelMap.join('\n')}\n}`,
    ]

    return sections.filter(Boolean).join('\n\n') + '\n'
  }

  /** `{ a: T; b: U }` for a list of field short names. */
  private fieldsObject(names: string[]): string {
    const props = names
      .filter((name) => this.schema.fields[name])
      .map((name) => {
        const def = this.schema.fields[name]
        const doc = def.custom?.description ? `/** ${def.custom.description.replace(/\*\//g, '* /')} */\n  ` : ''
        return `${doc}${prop(name)}: ${this.valueType(def, name)}`
      })

    return props.length ? `{\n  ${props.join('\n  ')}\n}` : 'Record<string, never>'
  }

  private valueType(def: SchemaFieldDef, name: string): string {
    const t = def.fieldtype

    if (TEXT.includes(t) || t === 'date') return 'string | null'
    if (t === 'rte' || t === 'wysiwyg') return this.use('RichText') + ' | null'
    if (t === 'number' || t === 'slider' || t === 'duration') return 'number | null'
    if (t === 'range_slider') return this.use('Range') + ' | null'
    if (t === 'toggle') return 'boolean'
    if (t === 'file') return this.use('File') + ' | null'
    if (t === 'member') return `${this.use('MemberRef')}[]`

    if (['select', 'radio', 'checkboxes', 'multi_select', 'selectable_buttons'].includes(t)) {
      const option = def.options ? def.options.map(literal).join(' | ') || 'never' : 'string'
      return def.multiple ? `Array<${option}>` : `${option} | null`
    }

    if (t === 'grid' || t === 'file_grid') {
      return `${this.gridRow(def, name)}[]`
    }

    if (t === 'relationship') {
      const targets = def.channels?.length
        ? def.channels.map((c) => `${pascal(c)}Entry`).join(' | ')
        : 'AnyEntry'
      return `${this.use('Related')}<${targets}>[]`
    }

    if (t === 'fluid_field') {
      const names = (def.blocks ?? []).map((b) => this.block(b.type, b.source))
      if (!names.length) return 'never[]'
      // Named union for the field, e.g. PageBuilderBlock
      const unionName = `${pascal(name)}Block`
      this.unions.set(unionName, names)
      return `${unionName}[]`
    }

    // Third-party fieldtype that maps itself and describes its value (headless_ee_schema()).
    // Unsupported too: that's what the API sends if the fieldtype's mapper fails.
    if (def.custom?.ts) return `(${def.custom.ts}) | ${this.use('Unsupported')}`

    // notes, other third-party fieldtypes: the API returns { type: 'unsupported', ... }
    return this.use('Unsupported')
  }

  private block(type: string, source: 'group' | 'field'): string {
    const name = `${pascal(type)}Block`
    if (!this.blocks.has(name)) {
      this.blocks.set(name, '') // reserve to stop recursion
      const fieldNames = source === 'group' ? (this.schema.field_groups[type]?.fields ?? []) : [type]
      const fields = this.fieldsObject(fieldNames)
      this.use('Block')
      this.blocks.set(name, `export interface ${name} extends Block<'${type}', ${fields}, '${source}'> {}`)
    }
    return name
  }

  private blockTypeOf(blockName: string): string {
    const decl = this.blocks.get(blockName) ?? ''
    return decl.match(/Block<'([^']+)'/)?.[1] ?? blockName
  }

  private gridRow(def: SchemaFieldDef, fieldName: string): string {
    const name = `${pascal(fieldName)}Row`
    if (!this.rows.has(name)) {
      this.rows.set(name, '')
      const cols = Object.entries(def.columns ?? {}).map(
        ([col, colDef]) => `${prop(col)}: ${this.valueType(colDef, col)}`,
      )
      const fields = cols.length ? `{\n  ${cols.join('\n  ')}\n}` : 'Record<string, never>'
      this.use('GridRow')
      this.rows.set(name, `export interface ${name} extends GridRow<${fields}> {}`)
    }
    return name
  }

  private use(type: string): string {
    this.used.add(type)
    return type
  }

  /** Named Fluid unions, emitted after the blocks they reference. */
  private unionDeclarations(): string[] {
    return [...this.unions].map(([name, members]) => `export type ${name} = ${members.join(' | ')}`)
  }
}

function header(schema: Schema, imports: string[]): string {
  const lines = [
    '// Generated by @dabon-dev/headless-ee-cli from the Headless EE schema. Do not edit by hand.',
    `// Site: ${schema.site} · contract ${schema.contract_version} · add-on ${schema.addon_version}`,
    '// Regenerate with: npx headless-ee codegen',
  ]
  if (imports.length) {
    lines.push('', `import type { ${imports.join(', ')} } from '@dabon-dev/headless-ee-core'`)
  }
  return lines.join('\n')
}

function section(title: string, decls: string[]): string {
  const body = decls.filter(Boolean)
  return body.length ? `// ${title}\n\n${body.join('\n\n')}` : ''
}

/** "page_builder" / "about-us" → "PageBuilder" / "AboutUs" */
export function pascal(name: string): string {
  const out = name
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((p) => p[0].toUpperCase() + p.slice(1))
    .join('')
  return /^[0-9]/.test(out) ? `_${out}` : out
}

function prop(name: string): string {
  return /^[A-Za-z_$][\w$]*$/.test(name) ? name : JSON.stringify(name)
}

function literal(value: string): string {
  return JSON.stringify(value)
}
