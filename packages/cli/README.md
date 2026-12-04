# @dabon-dev/headless-ee-cli

Optional codegen for **Headless EE** (an ExpressionEngine add-on that turns EE into a headless CMS): writes TypeScript types for your channels, blocks and Grid rows from your site's schema.

```bash
npm install -D @dabon-dev/headless-ee-cli
npx headless-ee codegen --out types/headless-ee.d.ts
```

The endpoint and token come from `--endpoint` / `--token`, the environment, or `./.env` (`HEADLESS_EE_ENDPOINT` / `HEADLESS_EE_TOKEN`, or `NUXT_EE_ENDPOINT` / `NUXT_EE_TOKEN`).

Most projects type each block in its own `types.ts` instead; codegen is useful as a full reference. Docs: [github.com/dabon-dev/headless-ee-js](https://github.com/dabon-dev/headless-ee-js).

MIT licence. The Headless EE add-on itself is sold separately.
