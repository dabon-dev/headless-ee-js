/**
 * Types for the Headless EE JSON contract (v1).
 *
 * The generic parameters let generated types (from `codegen`) narrow these to a site's
 * real channels, fields and blocks. Without codegen everything still type-checks loosely.
 */

/** Response envelope for successful requests. */
export interface ApiResponse<TData, TMeta = Record<string, unknown>> {
  data: TData
  meta: TMeta
}

/** Response envelope for failed requests. */
export interface ApiErrorBody {
  error: { status: number; code: string; message: string }
}

export interface RichText {
  html: string
}

export interface ImageManipulation {
  url: string
  width: number | null
  height: number | null
}

export interface File {
  type: 'file'
  id: number
  url: string
  filename: string
  title: string | null
  /** Use as alt text. */
  description: string | null
  credit: string | null
  location: string | null
  mime_type: string
  size: number
  width: number | null
  height: number | null
  manipulations: Record<string, ImageManipulation>
}

export interface Range {
  min: number
  max: number
}

export interface MemberRef {
  id: number
  screen_name: string
}

export interface Category {
  id: number
  group: string | null
  name: string
  url_title: string
  parent_id: number | null
}

/** A Grid row. `id` is null for rows that haven't been saved yet (live preview). */
export interface GridRow<TFields = Record<string, unknown>> {
  id: number | null
  fields: TFields
}

/**
 * Value of a fieldtype the add-on has no mapper for (and that doesn't map itself), or whose
 * own mapper failed. `raw` is null when the mapper failed; `error` says why.
 */
export interface Unsupported {
  type: 'unsupported'
  fieldtype: string
  raw: unknown
  error?: string
}

/** A related entry beyond the requested `depth`. */
export interface EntryRef<TChannel extends string = string> {
  type: 'entry_ref'
  id: number
  channel: TChannel
  title: string
  url_title: string
  path: string | null
  url: string | null
}

/**
 * One item in a Fluid field.
 * - `source: 'group'`: a Fluid field group; `type` is the group's short name.
 * - `source: 'field'`: a single field added to the Fluid field; `type` is the field's short name.
 */
export interface Block<
  TType extends string = string,
  TFields = Record<string, unknown>,
  TSource extends 'group' | 'field' = 'group' | 'field',
> {
  /** Opaque and unique within the entry. Use as a key, never parse it. */
  id: string
  type: TType
  source: TSource
  fields: TFields
}

/**
 * Props for a block component: the block's fields. Type your block's fields yourself,
 * using the value types in this file:
 *
 *   export type CardProps = BlockProps<{ card_title: string | null; card_image: File | null }>
 *   defineProps<CardProps>()
 */
export interface BlockProps<TFields = Record<string, unknown>> {
  fields: TFields
}

export interface Entry<TChannel extends string = string, TFields = Record<string, unknown>> {
  type: 'entry'
  /** null for a new, unsaved entry in live preview. */
  id: number | null
  site: string
  channel: TChannel
  title: string
  url_title: string
  status: string
  /** Frontend path from the channel URL pattern, or null if the channel has none. */
  path: string | null
  url: string | null
  entry_date: string | null
  edit_date: string | null
  expiration_date: string | null
  author: MemberRef | null
  categories: Category[]
  fields: TFields
}

/** A related entry: a full entry within `depth`, otherwise a reference. */
export type Related<TEntry extends Entry = Entry> = TEntry | EntryRef<TEntry['channel']>

export interface PaginationMeta {
  page: number
  per_page: number
  total: number
  total_pages: number
}

export interface PreviewMeta {
  preview: true
  expires_at: string
}

// ---------------------------------------------------------------------------
// Schema (GET /schema), consumed by codegen
// ---------------------------------------------------------------------------

export interface SchemaFieldDef {
  fieldtype: string
  label: string
  instructions?: string | null
  required: boolean
  /** Option fields. null = populated from another channel, unknown up front. */
  options?: string[] | null
  multiple?: boolean
  /** grid, file_grid */
  columns?: Record<string, SchemaFieldDef>
  /** relationship. null = any channel. */
  channels?: string[] | null
  limit?: number | null
  /** fluid_field */
  blocks?: Array<{ type: string; source: 'group' | 'field' }>
  /** Third-party fieldtypes that describe their own value (headless_ee_schema()). */
  custom?: { ts?: string; description?: string }
}

export interface Schema {
  contract_version: string
  addon_version: string
  site: string
  frontend_url: string | null
  channels: Array<{ name: string; title: string; url_pattern: string | null; fields: string[] }>
  fields: Record<string, SchemaFieldDef>
  field_groups: Record<string, { label: string; fields: string[] }>
  errors: string[]
}

/** Narrowing helpers. */
export const isUnsupported = (value: unknown): value is Unsupported =>
  typeof value === 'object' && value !== null && (value as { type?: unknown }).type === 'unsupported'

export const isEntry = (value: unknown): value is Entry =>
  typeof value === 'object' && value !== null && (value as { type?: unknown }).type === 'entry'

export const isEntryRef = (value: unknown): value is EntryRef =>
  typeof value === 'object' && value !== null && (value as { type?: unknown }).type === 'entry_ref'
