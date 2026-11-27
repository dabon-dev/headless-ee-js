<script setup lang="ts">
import { Blocks } from '@headless-ee/vue'
import type { AnyEntry } from '~~/types/headless-ee'

// Any channel with a page builder; codegen's AnyEntry narrows as channels are added
defineProps<{ entry: AnyEntry }>()
</script>

<template>
  <main>
    <Blocks :blocks="entry.fields.page_builder" />

    <nav v-if="entry.fields.related_pages.length" class="related">
      <h3>Related</h3>
      <NuxtLink v-for="rel in entry.fields.related_pages" :key="rel.id ?? rel.url_title" :to="rel.path ?? '#'">{{ rel.title }}</NuxtLink>
    </nav>
  </main>
</template>

<style scoped>
.related { margin-top: 2rem; display: flex; gap: 1rem; align-items: baseline; }
</style>
