<script setup lang="ts">
defineProps<{
  fields: {
    card_title: string | null
    card_body: { html: string } | null
    card_image: { url: string; description: string | null; width: number | null; height: number | null } | null
  }
}>()
</script>

<template>
  <article class="card">
    <img v-if="fields.card_image" :src="fields.card_image.url" :alt="fields.card_image.description ?? ''"
      :width="fields.card_image.width ?? undefined" :height="fields.card_image.height ?? undefined">
    <div>
      <h2>{{ fields.card_title }}</h2>
      <div v-if="fields.card_body" v-html="fields.card_body.html" />
    </div>
  </article>
</template>

<style scoped>
.card { display: flex; gap: 1.5rem; border: 1px solid #ddd; border-radius: 8px; padding: 1.5rem; margin: 1rem 0; }
img { max-width: 160px; height: auto; object-fit: contain; }
h2 { margin-top: 0; }
</style>
