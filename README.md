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
npx headless-ee codegen --endpoint "https://cms.example.com/index.php?ACT=45" --token "$TOKEN" --out types/headless-ee.d.ts
# or set HEADLESS_EE_ENDPOINT / HEADLESS_EE_TOKEN
```

This writes one interface per block (`CardBlock`), Grid row (`SpecRowsRow`) and channel entry (`PagesEntry`), plus `AnyBlock`, `AnyEntry`, `BlockTypes` and `ChannelEntries` maps. Pass them to the client (`client.resolve<AnyEntry>(path)`) and use them as component props (`defineProps<{ fields: CardBlock['fields'] }>()`). Codegen refuses to run if the schema reports content-model errors, such as two block types with the same name.

## Development

```bash
npm install
npm run build
npm test
cd examples/nuxt && cp .env.example .env   # set NUXT_EE_ENDPOINT / NUXT_EE_TOKEN
npm run dev -w examples/nuxt
```
