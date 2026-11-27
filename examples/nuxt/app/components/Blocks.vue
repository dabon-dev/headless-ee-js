<script setup lang="ts">
import type { Component } from 'vue'
import HeroBlock from './blocks/HeroBlock.vue'
import CardBlock from './blocks/CardBlock.vue'
import SpecTableBlock from './blocks/SpecTableBlock.vue'
import QuoteBlock from './blocks/QuoteBlock.vue'

// Block type (EE field group / field short name) → component
const registry: Record<string, Component> = {
  hero: HeroBlock,
  card: CardBlock,
  spec_table: SpecTableBlock,
  quote: QuoteBlock,
}

defineProps<{ blocks: Array<{ id: string; type: string; source: string; fields: Record<string, any> }> }>()
</script>

<template>
  <template v-for="block in blocks" :key="block.id">
    <component :is="registry[block.type]" v-if="registry[block.type]" :fields="block.fields" />
    <div v-else class="missing-block">
      No component for block type <code>{{ block.type }}</code> ({{ block.source }})
      <pre>{{ block.fields }}</pre>
    </div>
  </template>
</template>

<style scoped>
.missing-block { border: 2px dashed #d33; padding: 1rem; margin: 1rem 0; color: #a00; }
.missing-block pre { font-size: 12px; white-space: pre-wrap; }
</style>
