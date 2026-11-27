<script setup lang="ts">
// Opened by EE Live Preview: /preview?token=...&path=/about-us
const route = useRoute()
const token = String(route.query.token ?? '')

const { data, error } = await useFetch(`/api/ee/preview/${token}`)
</script>

<template>
  <div>
    <div class="preview-bar">Preview</div>
    <EntryView v-if="data" :entry="data.data" />
    <main v-else-if="error"><p>Preview unavailable: {{ error.statusMessage }}</p></main>
  </div>
</template>

<style scoped>
.preview-bar { background: #ffd54a; text-align: center; font-size: 12px; padding: 2px; font-weight: 600; }
</style>
