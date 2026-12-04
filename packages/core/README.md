# @dabon-dev/headless-ee-core

Framework-agnostic client, TypeScript types and helpers for **Headless EE**, an ExpressionEngine add-on that turns EE into a headless CMS.

```bash
npm install @dabon-dev/headless-ee-core
```

```ts
import { createClient } from '@dabon-dev/headless-ee-core'

// Server-side only: keep the token out of the browser
const ee = createClient({ endpoint: process.env.HEADLESS_EE_ENDPOINT!, token: process.env.HEADLESS_EE_TOKEN! })

const page = await ee.resolve('/about')            // the entry for a frontend path
const { items } = await ee.listEntries('blog', { perPage: 10 })
const preview = await ee.getPreview(token)         // Live Preview (token from the /preview URL)
```

Also included:

- **Types** for the JSON the add-on returns: `Entry`, `Block`, `BlockProps`, `RichText`, `File`, `GridRow`, `Related`, …
- **Preview helpers**: `frameAncestorsPolicy()` (the CSP header that lets the EE control panel frame your `/preview` page) and `previewToken()`.
- **Block helpers** used by the framework packages: `blockComponentName()`, `blockTypeFromPath()`, `suggestTypes()`, …

For rendering blocks with Vue or Nuxt, see [`@dabon-dev/headless-ee-vue`](https://www.npmjs.com/package/@dabon-dev/headless-ee-vue). Full docs and an example Nuxt app: [github.com/dabon-dev/headless-ee-js](https://github.com/dabon-dev/headless-ee-js).

MIT licence. The Headless EE add-on itself is sold separately.
