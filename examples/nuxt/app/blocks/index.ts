import { blocksFromGlob } from '@headless-ee/vue'

/**
 * Block registry: one folder per EE block type, named exactly like the EE field group
 * (or field) short name, holding an XxxBlock.vue and its types.ts:
 *
 *   blocks/card/CardBlock.vue  →  renders block type "card"
 *
 * Adding a block = adding a folder; nothing to register here.
 */
export const blocks = blocksFromGlob(import.meta.glob('./*/*Block.vue', { eager: true }))
