<script setup lang="ts">
import { computed } from 'vue'
import type { File } from '@headless-ee/core' // not the browser's built-in File
import type { GalleryProps } from './types'
const props = defineProps<GalleryProps>()
// Rows without an image (e.g. an empty Grid row) are skipped
const images = computed(() =>
    props.fields.gallery_grid
        .map((row, i) => ({ key: row.id ?? `new-${i}`, file: row.fields.gallery_image }))
        .filter((item): item is { key: number | string; file: File } => item.file !== null),
)
</script>
<template>
  <section v-if="images.length" class="gallery">
    <figure v-for="{ key, file } in images" :key="key" class="gallery__item">
      <img
          :src="file.url"
          :alt="file.description ?? ''"
          :width="file.width ?? undefined"
          :height="file.height ?? undefined"
          loading="lazy"
          decoding="async"
      >
      <figcaption v-if="file.title && file.title !== file.filename">
        {{ file.title }}
        <small v-if="file.credit">© {{ file.credit }}</small>
      </figcaption>
    </figure>
  </section>
</template>

<style scoped>
.gallery {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 1rem;
  margin: 1.5rem 0;
}
.gallery__item {
  margin: 0;
}
.gallery__item img {
  display: block;
  width: 100%;
  height: 220px;
  object-fit: cover;
  border-radius: 6px;
  background: #f2f2f2;
}
.gallery__item figcaption {
  font-size: 0.85rem;
  margin-top: 0.4rem;
  color: #555;
}
.gallery__item small {
  display: block;
  opacity: 0.7;
}
</style>