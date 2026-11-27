<script setup lang="ts">
// Opened by EE Live Preview: /preview?token=...&path=/about-us
const route = useRoute()
const token = String(route.query.token ?? '')

const { data, error } = await useFetch(`/api/preview/${token}`)
</script>

<template>
  <EntryView v-if="data" :entry="data.entry" />
  <main v-else-if="error"><p>Preview unavailable: {{ error.statusMessage }}</p></main>
</template>
