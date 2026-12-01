import type { BlockProps, File, GridRow } from '@headless-ee/core'

export type GalleryProps = BlockProps<{
    gallery_grid: GridRow<{
        gallery_image: File | null
    }>[]
}>