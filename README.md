# Headless EE — JS packages

Open-source frontend packages for **Headless EE**, an ExpressionEngine add-on that turns EE into a headless CMS.

> ⚠️ `@headless-ee/*` are **placeholder package names**. They will be renamed before the first npm publish.

| Package | What it does |
|---|---|
| `packages/core` | Framework-agnostic API client and types |
| `packages/vue` | `<Blocks>` renderer and component registry for Vue |
| `packages/cli` | `codegen`: generates TypeScript types from your site's schema |
| `examples/nuxt` | Example Nuxt app (also the dev playground) |

The JSON these packages consume is defined by the add-on's JSON contract (v1).

## Generating types

```bash
npx headless-ee codegen --out types/headless-ee.d.ts
# endpoint/token from --endpoint/--token, the environment, or ./.env:
# HEADLESS_EE_ENDPOINT / HEADLESS_EE_TOKEN, or NUXT_EE_ENDPOINT / NUXT_EE_TOKEN
# (in examples/nuxt: npm run codegen)
```

This writes one interface per block (`CardBlock`), Grid row (`SpecRowsRow`) and channel entry (`PagesEntry`), plus `AnyBlock`, `AnyEntry`, `BlockTypes` and `ChannelEntries` maps. Pass them to the client (`client.resolve<AnyEntry>(path)`) and use them as component props (`defineProps<{ fields: CardBlock['fields'] }>()`). Codegen refuses to run if the schema reports content-model errors, such as two block types with the same name.

## Rendering blocks (Vue / Nuxt)

```ts
// blocks.ts
import { defineBlocks } from '@headless-ee/vue'
import type { BlockTypes } from './types/headless-ee'
export const blocks = defineBlocks<BlockTypes>({ card: CardBlock, hero: HeroBlock })

// plugin (Nuxt: plugins/headless-ee.ts)
nuxtApp.vueApp.use(HeadlessEE, { blocks })
```

```vue
<Blocks :blocks="entry.fields.page_builder" />
```

Each block component receives the block's `fields` as a prop (`defineProps<{ fields: CardBlock['fields'] }>()`). A block type with no component shows a visible placeholder in development and renders nothing in production. Use the `#missing="{ block }"` slot to customise this. Because the registry is typed against `BlockTypes`, a misspelled block name or a component with the wrong `fields` fails type-checking.

## Running the example frontends in Docker

The example Nuxt app can run as a standalone production container, one per EE (MSM) site, completely separate from the EE stack. It reaches EE over HTTP only.

```bash
# EE running first (add-on repo: docker compose up -d)
docker compose up -d --build     # site1 → :3000 (examples/nuxt/.env), site2 → :3001 (examples/nuxt/.env.site2)
docker compose logs -f
docker compose down
```

- The env files are not copied into the image; they're read when the containers start.
- `ENVIRONMENT=development` (or `dev`) in an env file turns on development aids, such as placeholders for blocks without a component, in that production container. Apply it with `docker compose up -d` (a restart, no rebuild). Anything else means production.
- The compose file uses **host networking** (native Docker on Linux/WSL), so `localhost:8000` in the env files reaches EE unchanged. On a real server, map ports and point `NUXT_EE_ENDPOINT` at EE's public URL instead.
- The containers restart with Docker (`restart: unless-stopped`). Stop them (`docker compose stop`) before using `npm run dev` on the same ports.

## Development

```bash
npm install
npm run build
npm test
cd examples/nuxt && cp .env.example .env   # set NUXT_EE_ENDPOINT / NUXT_EE_TOKEN
npm run dev -w examples/nuxt
```
