<script setup lang="ts">
// Any frontend path → the EE entry at that path (channel URL patterns + homepage setting)
const route = useRoute()

const { data: entry, error } = await useFetch('/api/resolve', { query: { path: route.path } })
if (error.value) {
  throw createError({ statusCode: error.value.statusCode ?? 500, statusMessage: error.value.statusMessage, fatal: true })
}
</script>

<template>
  <EntryView v-if="entry" :entry="entry" />
</template>
