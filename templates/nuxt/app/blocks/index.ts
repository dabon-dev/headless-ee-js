import { blocksFromGlob } from '@dabon-dev/headless-ee-vue'

// The folder name is the EE block type: blocks/hero/HeroBlock.vue renders "hero" blocks
export const blocks = blocksFromGlob(import.meta.glob('./*/*Block.vue', { eager: true }))
