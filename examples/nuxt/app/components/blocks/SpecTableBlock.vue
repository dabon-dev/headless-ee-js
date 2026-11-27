<script setup lang="ts">
import type { GridRow } from '@headless-ee/core'
defineProps<{
  fields: { spec_rows: GridRow<{ spec_label: string | null; spec_value: string | null }>[] }
}>()
</script>

<template>
  <table class="specs">
    <tr v-for="(row, i) in fields.spec_rows" :key="row.id ?? `new-${i}`">
      <th>{{ row.fields.spec_label }}</th>
      <td>{{ row.fields.spec_value }}</td>
    </tr>
  </table>
</template>

<style scoped>
.specs { border-collapse: collapse; margin: 1rem 0; width: 100%; }
th, td { border: 1px solid #ddd; padding: .5rem .75rem; text-align: left; }
th { background: #f6f6f6; width: 30%; }
</style>
