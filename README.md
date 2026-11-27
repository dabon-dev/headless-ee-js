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

## Development

```bash
npm install
npm run build
npm test
cd examples/nuxt && cp .env.example .env   # set NUXT_EE_ENDPOINT / NUXT_EE_TOKEN
npm run dev -w examples/nuxt
```
