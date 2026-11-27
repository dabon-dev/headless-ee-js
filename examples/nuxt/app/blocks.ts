import { defineBlocks } from '@headless-ee/vue'
import type { BlockTypes } from '~~/types/headless-ee'
import HeroBlock from './components/blocks/HeroBlock.vue'
import CardBlock from './components/blocks/CardBlock.vue'
import SpecTableBlock from './components/blocks/SpecTableBlock.vue'
import QuoteBlock from './components/blocks/QuoteBlock.vue'

// Block type → component. Typed against the generated BlockTypes, so a wrong
// block name or a component with mismatched `fields` fails `npm run typecheck`.
export const blocks = defineBlocks<BlockTypes>({
  hero: HeroBlock,
  card: CardBlock,
  spec_table: SpecTableBlock,
  quote: QuoteBlock,
})
