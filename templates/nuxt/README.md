# Headless EE website (Nuxt)

A Nuxt website for an ExpressionEngine site running **Headless EE**. Everything that connects it to EE is in place: you add your EE details to `.env`, then one component per block type.

| File | What it does |
|---|---|
| `.env` (copy `.env.example`) | Your EE endpoint and API token, and the control panel's address for Live Preview |
| `nuxt.config.ts` | Reads those values on the server, so the token never reaches the browser |
| `server/utils/headless-ee.ts` | The API client, and clear errors when EE can't be reached |
| `server/api/resolve.get.ts` | Finds the EE entry at a page's path |
| `server/api/preview/[token].get.ts` | Fetches an unsaved entry for Live Preview |
| `server/middleware/frame-ancestors.ts` | Lets EE's control panel show `/preview` in its preview pane |
| `app/pages/[...slug].vue` | Every page: asks EE which entry lives at the URL and renders its blocks |
| `app/pages/preview.vue` | The Live Preview page |
| `app/blocks/` | One folder per block type, e.g. `app/blocks/hero/HeroBlock.vue` and `types.ts`. Empty to start with. |
| `app/plugins/headless-ee.ts` | Registers your blocks; in development, shows a placeholder for blocks without a component |

The step-by-step guide: [Getting started](https://github.com/dabon-dev/headless-ee-js/blob/main/docs/getting-started.md).
