# Example Nuxt site

A Nuxt 4 website for an ExpressionEngine site running **Headless EE**. It's the finished result of the [Getting started](../../docs/getting-started.md) guide, and the playground for developing these packages.

- `app/pages/[...slug].vue`: every URL asks EE which entry lives there, and renders its page builder
- `app/pages/preview.vue`: EE's Live Preview
- `app/blocks/<type>/`: one folder per block type (the EE field group's short name), with `<Name>Block.vue` and `types.ts`
- `server/`: the API client and routes. The token stays on the server.

## Run it

1. Set up EE with Headless EE, and do "Your first block" from the add-on's Manual.
2. `cp .env.example .env`, and fill in your Endpoint and API token.
3. From the repo root: `npm install && npm run build`, then `npm run dev -w examples/nuxt`, and open http://localhost:3000.

To run it in Docker instead, see "Running the example frontends in Docker" in the [repo README](../../README.md).
