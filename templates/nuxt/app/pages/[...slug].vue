<script setup lang="ts">
import { Blocks } from '@dabon-dev/headless-ee-vue'
import type { Block, Entry } from '@dabon-dev/headless-ee-core'

// An EE entry with a page builder (the Fluid field from section 2)
type Page = Entry<string, { page_builder?: Block[] }>

const route = useRoute()
const { data: entry, error } = await useFetch<Page>('/api/resolve', {
  query: { path: computed(() => route.path) },
})

// No entry at this path in EE → a real 404
if (error.value) {
  throw createError({ statusCode: error.value.statusCode ?? 500, statusMessage: error.value.statusMessage, fatal: true })
}

useHead({ title: () => entry.value?.title ?? '' })
</script>

<template>
  <main v-if="entry">
    <Blocks :blocks="entry.fields.page_builder ?? []" />
  </main>
</template>
