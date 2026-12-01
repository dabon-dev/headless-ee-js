import type { BlockProps } from '@headless-ee/core'

// EE field group "hero"
export type HeroProps = BlockProps<{
  hero_heading: string | null
  hero_style: 'light' | 'dark' | null
}>
