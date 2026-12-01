import type { BlockProps, GridRow, RichText } from '@headless-ee/core'
export type FaqProps = BlockProps<{
    faq_title: string | null
    faq_items: GridRow<{
        question: string | null
        answer: RichText | null
    }>[]
}>