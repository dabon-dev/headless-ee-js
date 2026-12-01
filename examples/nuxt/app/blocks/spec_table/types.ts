import type { BlockProps, GridRow } from '@headless-ee/core'

// EE field group "spec_table" (a Grid of label/value rows)
export type SpecTableProps = BlockProps<{
  spec_rows: GridRow<{
    spec_label: string | null
    spec_value: string | null
  }>[]
}>
