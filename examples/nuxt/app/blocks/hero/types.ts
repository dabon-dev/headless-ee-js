import type { BlockProps, RichText } from '@headless-ee/core'

export type HeroProps = BlockProps<{
    hero_heading: string | null
    hero_text: RichText | null
}>