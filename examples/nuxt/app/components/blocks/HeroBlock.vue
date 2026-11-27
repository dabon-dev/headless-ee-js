<script setup lang="ts">
defineProps<{ fields: { hero_heading: string | null; hero_style: 'light' | 'dark' | null } }>()
</script>

<template>
  <section class="hero" :class="fields.hero_style ?? 'light'">
    <h1>{{ fields.hero_heading }}</h1>
  </section>
</template>

<style scoped>
.hero { padding: 3rem 2rem; border-radius: 8px; margin: 1rem 0; background: #eef2f7; }
.hero.dark { background: #1d2733; color: #fff; }
h1 { margin: 0; }
</style>
