import { describe, expect, it } from 'vitest'
import type { Schema } from '@dabon-dev/headless-ee-core'
import { generateTypes, pascal } from './generate'
import fixture from './__fixtures__/schema.json'

const schema = fixture as unknown as Schema

describe('generateTypes', () => {
  const out = generateTypes(schema)

  it('matches the snapshot for the fixture site', () => {
    expect(out).toMatchSnapshot()
  })

  it('emits a block per field group and standalone field', () => {
    expect(out).toContain("export interface CardBlock extends Block<'card', {")
    expect(out).toContain("export interface QuoteBlock extends Block<'quote', {")
    expect(out).toMatch(/Block<'quote', \{\s+quote: string \| null\s+\}, 'field'>/)
  })

  it('maps fieldtypes per the contract', () => {
    expect(out).toContain('card_body: RichText | null')
    expect(out).toContain('card_image: File | null')
    expect(out).toContain('hero_style: "light" | "dark" | null')
    expect(out).toContain('spec_rows: SpecRowsRow[]')
    expect(out).toContain('related_pages: Related<PagesEntry>[]')
    expect(out).toContain('page_builder: PageBuilderBlock[]')
  })

  it('emits unions, the block map and the channel map', () => {
    expect(out).toContain('export type PageBuilderBlock = HeroBlock | CardBlock | SpecTableBlock | QuoteBlock')
    expect(out).toMatch(/export interface BlockTypes \{[^}]*card: CardBlock/s)
    expect(out).toMatch(/export interface ChannelEntries \{\s+pages: PagesEntry\s+\}/)
  })

  it('imports only the core types it uses', () => {
    expect(out).toMatch(/import type \{ Block, Entry, File, GridRow, Related, RichText \} from '@dabon-dev\/headless-ee-core'/)
  })

  it('handles options from other channels, multi-selects and unknown fieldtypes', () => {
    const custom: Schema = {
      ...schema,
      channels: [{ name: 'news-items', title: 'News', url_pattern: null, fields: ['tags', 'colour', 'who', 'loc'] }],
      fields: {
        tags: { fieldtype: 'checkboxes', label: 'Tags', required: false, options: ['a', 'b'], multiple: true },
        colour: { fieldtype: 'select', label: 'Colour', required: false, options: null, multiple: false },
        who: { fieldtype: 'member', label: 'Who', required: false },
        loc: { fieldtype: 'smart_map', label: 'Location', required: false },
      },
      field_groups: {},
    }
    const res = generateTypes(custom)
    expect(res).toContain('export interface NewsItemsEntry')
    expect(res).toContain('tags: Array<"a" | "b">')
    expect(res).toContain('colour: string | null')
    expect(res).toContain('who: MemberRef[]')
    expect(res).toContain('loc: Unsupported')
  })

  it('uses the TypeScript a third-party fieldtype gives for its value', () => {
    const custom: Schema = {
      ...schema,
      channels: [{ name: 'places', title: 'Places', url_pattern: null, fields: ['loc'] }],
      fields: {
        loc: {
          fieldtype: 'smart_map',
          label: 'Location',
          required: false,
          custom: { ts: "{ type: 'map_point'; lat: number; lng: number } | null", description: 'A map point' },
        },
      },
      field_groups: {},
    }
    const res = generateTypes(custom)
    expect(res).toContain("/** A map point */\n  loc: ({ type: 'map_point'; lat: number; lng: number } | null) | Unsupported")
    expect(res).toMatch(/import type \{[^}]*Unsupported[^}]*\}/)
  })
})

describe('pascal', () => {
  it.each([
    ['page_builder', 'PageBuilder'],
    ['about-us', 'AboutUs'],
    ['3d_model', '_3dModel'],
  ])('%s → %s', (input, expected) => expect(pascal(input)).toBe(expected))
})
