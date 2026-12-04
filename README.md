# Headless EE — JS packages

Open-source frontend packages for **Headless EE**, an ExpressionEngine add-on that turns EE into a headless CMS.

| Package | What it does |
|---|---|
| [`@dabon-dev/headless-ee-core`](packages/core) | Framework-agnostic API client, types and helpers |
| [`@dabon-dev/headless-ee-vue`](packages/vue) | `<Blocks>` renderer and component registry for Vue |
| [`@dabon-dev/headless-ee-cli`](packages/cli) | `headless-ee codegen`: generates TypeScript types from your site's schema (optional) |
| [`templates/nuxt`](templates/nuxt) | Starter website: `nuxi init --template gh:dabon-dev/headless-ee-js/templates/nuxt` |
| `examples/nuxt` | Example Nuxt app (also the dev playground) |

```bash
npm install @dabon-dev/headless-ee-core @dabon-dev/headless-ee-vue
npm install -D @dabon-dev/headless-ee-cli   # optional, for codegen
```

The JSON these packages consume is defined by the add-on's JSON contract (v1).

**New here?** [Getting started](docs/getting-started.md) builds a Nuxt website for your EE content step by step: rendering blocks with your own components, and Live Preview. The EE side (your first block, settings, API token) is in the add-on's Manual, under **Add-Ons → Headless EE → Manual**.

## Generating types

```bash
npx headless-ee codegen --out types/headless-ee.d.ts
# endpoint/token from --endpoint/--token, the environment, or ./.env:
# HEADLESS_EE_ENDPOINT / HEADLESS_EE_TOKEN, or NUXT_EE_ENDPOINT / NUXT_EE_TOKEN
```

Optional. It writes one interface per block (`CardBlock`), Grid row and channel entry, plus `AnyBlock`, `AnyEntry`, `BlockTypes` and `ChannelEntries` maps. It's useful as a reference or to copy from. Most projects type each block in its own `types.ts` instead (see "Adding a block"). Codegen refuses to run if the schema reports content-model errors, such as two block types with the same name.

## Rendering blocks (Vue / Nuxt)

One folder per block type, named exactly like the EE field group's short name. The folders register themselves:

```ts
// app/blocks/index.ts: finds every app/blocks/<type>/<Name>Block.vue
import { blocksFromGlob } from '@dabon-dev/headless-ee-vue'
export const blocks = blocksFromGlob(import.meta.glob('./*/*Block.vue', { eager: true }))

// plugin (Nuxt: app/plugins/headless-ee.ts)
nuxtApp.vueApp.use(HeadlessEE, { blocks, showMissing: import.meta.dev })
```

```vue
<Blocks :blocks="entry.fields.page_builder" />
```

Each block component receives the block's data as the `fields` prop, typed in its own `types.ts` (`defineProps<HeroProps>()`; see "Adding a block"). A block type with no component shows a visible placeholder in development, with a starter component and `types.ts` built from the block's real data, and renders nothing in production. Use the `#missing="{ block }"` slot to customise this. [Getting started](docs/getting-started.md) walks through it.

**Prefer an explicit list?** `defineBlocks` takes the map yourself. Typed against the `BlockTypes` map from `headless-ee codegen`, a misspelled block name or a component with the wrong `fields` fails type-checking:

```ts
import { defineBlocks } from '@dabon-dev/headless-ee-vue'
import type { BlockTypes } from './types/headless-ee'
export const blocks = defineBlocks<BlockTypes>({ card: CardBlock, hero: HeroBlock })
```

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

### Development mode with hot reload

To work on blocks, run both sites as `nuxt dev` (repo mounted, hot reload). Set this in the repo's `.env` (see `.env.example`), then `docker compose up -d`:

```bash
COMPOSE_FILE=docker-compose.yaml:docker-compose.dev.yaml   # both sites in dev mode
# COMPOSE_FILE=docker-compose.yaml                         # both production
```

It's the same services and ports (3000/3001), so EE's Frontend URLs and Live Preview keep working. Save a file in `examples/nuxt/app/blocks/…` and both sites, including Live Preview panes, update in about a second. New block folders are picked up without a restart, and nothing needs rebuilding in this mode. Each dev server has its own build folder (`.nuxt`, `.nuxt-site2`). Changes to `packages/*` need `docker compose restart site1 site2`.

## Adding a block

1. In EE, create the field group (or field) and add it to the Fluid field. Its **short name** is the block type, e.g. `gallery`. (Step by step: "Your first block" in the add-on's Manual.)
2. Create `examples/nuxt/app/blocks/gallery/` with:
   - `GalleryBlock.vue`: `defineProps<GalleryProps>()` and the markup
   - `types.ts`: `export type GalleryProps = BlockProps<{ … }>`, using the value types from `@dabon-dev/headless-ee-core` (`RichText`, `File`, `GridRow`, `Related`, `MemberRef`, …)

That's it: the folder name registers it (`blocksFromGlob`). Until the component exists, development mode shows a placeholder with these steps and a `types.ts` **inferred from the block's real data**.

`headless-ee codegen` is optional. It writes a full typed snapshot of the schema if you want one (see "Generating types").

## Development

```bash
npm install
npm run build
npm test
cd examples/nuxt && cp .env.example .env   # set NUXT_EE_ENDPOINT / NUXT_EE_TOKEN
npm run dev -w examples/nuxt
```
