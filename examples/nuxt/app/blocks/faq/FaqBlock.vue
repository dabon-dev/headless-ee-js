<script setup lang="ts">
import type { FaqProps } from './types'

defineProps<FaqProps>()
</script>

<template>
  <section class="faq">
    <h2 v-if="fields.faq_title">{{ fields.faq_title }}</h2>
    <details v-for="(item, i) in fields.faq_items" :key="item.id ?? `new-${i}`" class="faq__item">
      <summary>{{ item.fields.question }}</summary>
      <div v-if="item.fields.answer" class="faq__answer" v-html="item.fields.answer.html" />
    </details>
  </section>
</template>

<style scoped>
.faq { margin: 2rem 0; }
.faq__item { border: 1px solid #ddd; border-radius: 6px; margin: .5rem 0; padding: .75rem 1rem; }
.faq__item summary { cursor: pointer; font-weight: 600; }
.faq__item[open] summary { margin-bottom: .5rem; }
.faq__answer :deep(p:last-child) { margin-bottom: 0; }
</style>
