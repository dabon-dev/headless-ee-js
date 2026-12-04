<script setup lang="ts">
import { Blocks } from '@dabon-dev/headless-ee-vue'
import type { Block, Entry } from '@dabon-dev/headless-ee-core'

type Page = Entry<string, { page_builder?: Block[] }>

const route = useRoute()
const { data, error } = await useFetch<{ entry: Page }>(
    () => `/api/preview/${route.query.token ?? ''}`,
)

// Previews are temporary: keep them out of search engines
useHead({ title: () => data.value?.entry.title ?? 'Preview', meta: [{ name: 'robots', content: 'noindex' }] })
</script>

<template>
  <main v-if="data">
    <Blocks :blocks="data.entry.fields.page_builder ?? []" />
  </main>
  <main v-else-if="error">
    <p>Preview unavailable: {{ error.statusMessage }}</p>
  </main>
</template>
