# @dabon-dev/headless-ee-vue

Render ExpressionEngine **Fluid blocks** with your own Vue components, for **Headless EE** (an ExpressionEngine add-on that turns EE into a headless CMS). Each EE field group is a block type, and each block type is one component.

```bash
npm install @dabon-dev/headless-ee-core @dabon-dev/headless-ee-vue
```

```ts
// One folder per block, named exactly like the EE field group's short name:
//   blocks/hero/HeroBlock.vue, blocks/hero/types.ts
import { blocksFromGlob, HeadlessEE } from '@dabon-dev/headless-ee-vue'

const blocks = blocksFromGlob(import.meta.glob('./blocks/*/*Block.vue', { eager: true }))
app.use(HeadlessEE, { blocks, showMissing: import.meta.env.DEV })
```

```vue
<Blocks :blocks="entry.fields.page_builder" />
```

Each component receives its block's data as the `fields` prop. In development, a block without a component shows a placeholder with a suggested `types.ts` and a starter component built from the block's real data.

Step-by-step guide for a Nuxt website, full docs and an example app: [github.com/dabon-dev/headless-ee-js](https://github.com/dabon-dev/headless-ee-js) ([Getting started](https://github.com/dabon-dev/headless-ee-js/blob/main/docs/getting-started.md)).

MIT licence. The Headless EE add-on itself is sold separately.
