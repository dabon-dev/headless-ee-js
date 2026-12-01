import type { BlockProps, File, RichText } from '@headless-ee/core'

// EE field group "card"
export type CardProps = BlockProps<{
  card_title: string | null
  card_body: RichText | null
  card_image: File | null
}>
