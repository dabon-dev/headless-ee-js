import type { BlockProps, RichText } from '@dabon-dev/headless-ee-core'

export type HeroProps = BlockProps<{
    hero_heading: string | null
    hero_text: RichText | null
}>