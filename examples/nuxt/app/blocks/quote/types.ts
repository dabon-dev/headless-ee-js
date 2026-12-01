import type { BlockProps } from '@headless-ee/core'

// EE single field "quote" added to the Fluid field
export type QuoteProps = BlockProps<{
  quote: string | null
}>
