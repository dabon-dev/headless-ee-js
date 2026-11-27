<script setup lang="ts">
import type { QuoteBlock } from '~~/types/headless-ee'

defineProps<{ fields: QuoteBlock['fields'] }>()
</script>

<template>
  <blockquote v-if="fields.quote">{{ fields.quote }}</blockquote>
</template>

<style scoped>
blockquote { border-left: 4px solid #888; margin: 1.5rem 0; padding: .5rem 1rem; font-style: italic; }
</style>
