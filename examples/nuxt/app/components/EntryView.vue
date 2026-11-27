<script setup lang="ts">
defineProps<{ entry: any }>()
</script>

<template>
  <main>
    <Blocks :blocks="entry.fields.page_builder ?? []" />

    <nav v-if="entry.fields.related_pages?.length" class="related">
      <h3>Related</h3>
      <NuxtLink v-for="rel in entry.fields.related_pages" :key="rel.id" :to="rel.path ?? '#'">{{ rel.title }}</NuxtLink>
    </nav>
  </main>
</template>

<style scoped>
.related { margin-top: 2rem; display: flex; gap: 1rem; align-items: baseline; }
</style>
