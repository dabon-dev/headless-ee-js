<script setup lang="ts">
import type { HeroProps } from './types'
defineProps<HeroProps>()
</script>

<template>
  <section class="hero">
    <!-- A text field is a plain string (or null if empty) -->
    <h1 v-if="fields.hero_heading">{{ fields.hero_heading }}</h1>
    <!-- A rich text field is { html: '…' }; v-html renders the HTML instead of showing tags -->
    <div v-if="fields.hero_text" class="hero__text" v-html="fields.hero_text.html" />
  </section>
</template>

<style scoped>
.hero {
  padding: 3rem 2rem;
  margin: 1rem 0;
  background: #eef2f7;
  border-radius: 8px;
}
.hero h1 {
  margin: 0 0 1rem;
}
</style>