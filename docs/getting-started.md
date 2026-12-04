# Getting started: your Nuxt website

This guide builds a Nuxt website for an ExpressionEngine site running **Headless EE**. By the end it:

- shows your EE pages, with each block rendered by your own Vue component
- shows unsaved changes in EE's **Live Preview** as editors type

## Before you start

- **ExpressionEngine with Headless EE**, and the **"Your first block"** steps from the add-on's Manual (**Add-Ons → Headless EE → Manual**) done. They create a **Hero** block, a **Pages** channel with a **Home** entry, the settings and an API token. You need:
  - the **Endpoint**, from Headless EE → Settings → API, e.g. `http://localhost:8000/index.php?ACT=40`
  - an **API token** with **Allow Live Preview** on (`hee_…`)
- **Docker**, to run the website. Or **Node.js 22+** if you'd rather run Nuxt directly (see the note in step 1).

Throughout this guide, EE is at `http://localhost:8000` and the website at `http://localhost:3000`. Use your own addresses.

---

## 1. Create the app

The website runs in its own Docker container, so you don't need Node.js on your computer. In a new, empty folder, e.g. `~/code/my-site`, create two files.

**`Dockerfile`**:

```
FROM node:22-bookworm-slim

# Run as the image's "node" user, so files npm creates belong to you
USER node
WORKDIR /app

# Wait until a Nuxt app has been created and installed, then start its dev server
CMD ["sh", "-c", "until [ -x node_modules/.bin/nuxt ]; do sleep 2; done; exec npm run dev -- --host 0.0.0.0"]
```

The container starts empty and waits. As soon as a Nuxt app is installed in the folder, it starts Nuxt's development server by itself. `--host 0.0.0.0` lets your browser reach the server from outside the container.

**`docker-compose.yaml`**:

```yaml
services:
  nuxt:
    build: .
    ports:
      - "127.0.0.1:3000:3000"
    volumes:
      - ./:/app
    restart: unless-stopped
    networks:
      - ee

networks:
  ee:
    name: my-ee_default   # your EE project's folder name + _default
    external: true        # it belongs to the EE project, which must be running
```

**The `networks` part** is for EE running in Docker on the same computer. It joins EE's Docker network, so the Nuxt server can reach EE by its container name, e.g. `http://app` (inside a container, `localhost` is the container itself). Docker names the network after the EE project's folder: `my-ee` → `my-ee_default`. `docker network ls` lists the names. If EE runs anywhere else, e.g. on a server, delete the `networks` lines; step 3 uses EE's normal address.

Start the container and create the app in it:

```bash
docker compose up -d
docker compose exec nuxt npx --yes nuxi@latest init . --template minimal --packageManager npm --no-gitInit --no-modules --force
```

`--force` lets `nuxi` use a folder that isn't empty; your two files stay. A few seconds after it finishes, **http://localhost:3000** shows *Welcome to Nuxt!*. From now on, `docker compose up -d` starts the site straight away, and changes to its files show up immediately.

Run npm commands with `docker compose exec nuxt npm <command>`, and see Nuxt's output and errors with `docker compose logs -f nuxt`.

> **Running Node directly instead?** Skip the two files. In the folder that will contain your site, run `npx nuxi@latest init my-site --template minimal --packageManager npm --no-gitInit`, then `cd my-site`. Leave out `docker compose exec nuxt` from the npm commands below, and start the site with `npm run dev`. This is also the simplest route when EE runs on your computer but not in Docker.

## 2. Install the Headless EE packages

```bash
docker compose exec nuxt npm install @dabon-dev/headless-ee-core @dabon-dev/headless-ee-vue
```

and TypeScript **5**, which Vue needs to read the block types you'll import from `types.ts` (step 5):

```bash
docker compose exec nuxt npm install -D typescript@^5
```

> **Not TypeScript 7.** A plain `npm install -D typescript` currently installs version 7, which doesn't provide the API Vue's compiler uses. Your block then fails with *"Failed to load TypeScript"* or *"No fs option provided to `compileScript`"*. Installing `typescript@^5` fixes both.

## 3. Connect it to EE

Two values connect the site to EE:

| Variable | Value |
|---|---|
| `NUXT_EE_ENDPOINT` | Your **Endpoint**, as the Nuxt server reaches it (see below) |
| `NUXT_EE_TOKEN` | Your API token (`hee_…`) |

**1. Create `.env`** in the site's folder (next to `nuxt.config.ts`):

```bash
NUXT_EE_ENDPOINT=http://app/index.php?ACT=40
NUXT_EE_TOKEN=hee_paste_your_token_here
```

**Which address?** The Nuxt **server** makes these requests, so use the address it can reach:

- **EE in Docker on the same computer** (with the `networks` part from step 1): EE's container name instead of `localhost:8000`, e.g. `http://app/index.php?ACT=40`.
- **Anything else** (Nuxt running directly, or EE on a server): the Endpoint exactly as the Settings page shows it.

Keep the `ACT` number from your own Endpoint. Addresses a **browser** opens are unaffected: the Frontend URL setting and `NUXT_FRAME_ANCESTORS` (step 6) stay on `localhost`.

Nuxt's `.gitignore` already keeps `.env` out of git.

**2. Declare them in `nuxt.config.ts`.** Replace the whole file with the following. The two keys must be **inside** `runtimeConfig`: Nuxt only fills `runtimeConfig` keys from `.env`.

```ts
// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },

  runtimeConfig: {
    // Server-only: never sent to the browser.
    eeEndpoint: '', // ← NUXT_EE_ENDPOINT
    eeToken: '',    // ← NUXT_EE_TOKEN
  },
})
```

**How they connect:** Nuxt fills each `runtimeConfig` key from an environment variable with the same name, prefixed with `NUXT_` and written in capitals with underscores: `eeEndpoint` ← `NUXT_EE_ENDPOINT`, `eeToken` ← `NUXT_EE_TOKEN`. The empty strings are just defaults. Keys at this level (not inside `public: {}`) stay on the server, so the token is never exposed.

## 4. Fetch pages from EE

Create **`server/utils/headless-ee.ts`**, a shared client for your server routes:

```ts
import { createClient, HeadlessEEError, type HeadlessEEClient } from '@dabon-dev/headless-ee-core'
import { isError, type H3Event } from 'h3'

let client: HeadlessEEClient | undefined

/** Server-only Headless EE client; the token never reaches the browser. */
export function useEE(event: H3Event): HeadlessEEClient {
  if (!client) {
    const { eeEndpoint, eeToken } = useRuntimeConfig(event)
    if (!eeEndpoint || !eeToken) {
      throw createError({
        statusCode: 500,
        statusMessage: 'NUXT_EE_ENDPOINT or NUXT_EE_TOKEN is empty: check .env, and that eeEndpoint and eeToken are inside runtimeConfig in nuxt.config.ts',
      })
    }
    client = createClient({ endpoint: eeEndpoint, token: eeToken })
  }
  return client
}

/** Turns Headless EE API errors into matching HTTP errors (404 stays 404). */
export function toH3Error(error: unknown) {
  if (error instanceof HeadlessEEError) {
    return createError({ statusCode: error.status, statusMessage: error.message })
  }
  if (isError(error)) {
    return error // already an HTTP error, e.g. from useEE()
  }
  // EE couldn't be reached: the real cause (e.g. "connect ECONNREFUSED") goes to the server log
  console.error('Headless EE request failed:', error)
  return createError({ statusCode: 502, statusMessage: 'Headless EE request failed' })
}
```

and **`server/api/resolve.get.ts`**, which turns a website path into the EE entry at that path:

```ts
export default defineEventHandler(async (event) => {
  const { path } = getQuery(event)
  try {
    return await useEE(event).resolve(String(path ?? '/'))
  } catch (error) {
    throw toH3Error(error)
  }
})
```

**Check it.** Load the new `.env` with `docker compose restart` (Nuxt reads it when it starts), then open:

**http://localhost:3000/api/resolve?path=/**

You should see your Home entry as JSON, without needing a token in the browser: your Nuxt server added it. If something's wrong, the error says what:

- **500 "NUXT_EE_ENDPOINT or NUXT_EE_TOKEN is empty"**: the values aren't reaching Nuxt. Check `.env`, and that `eeEndpoint` and `eeToken` are **inside** `runtimeConfig: { }` in `nuxt.config.ts`.
- **502 "Headless EE request failed"**: Nuxt can't reach EE. The real cause is in `docker compose logs nuxt`. Usually `NUXT_EE_ENDPOINT` is wrong, e.g. `localhost:8000` instead of `app` (step 3).
- **401**: the token is wrong. **404**: no entry at that path.

After changing `.env`, run `docker compose restart`. The page at `http://localhost:3000/` still shows the welcome screen; that's next.

## 5. Render your first block

Now EE pages become real pages. Every block type (here `hero`) is rendered by a component in a folder with the same name: `app/blocks/hero/HeroBlock.vue`. The folders are found automatically, so there's nothing to register.

**Where the files in this step go:**

```
app/
├── app.vue                 ← 5a
├── pages/[...slug].vue     ← 5b
├── blocks/index.ts         ← 5c
├── blocks/hero/            ← 5e (types.ts, HeroBlock.vue)
└── plugins/headless-ee.ts  ← 5c
```

### 5a. Show pages instead of the welcome screen

`app/app.vue` is the **outer shell of your whole site**: every page is shown inside it. The one `nuxi init` created shows `<NuxtWelcome />`, Nuxt's demo screen. Swap it for `<NuxtPage />`, which shows whichever page in `app/pages/` matches the current URL. Keep `<NuxtRouteAnnouncer />`: it tells screen readers when the page changes.

Replace **`app/app.vue`** with:

```vue
<template>
  <NuxtRouteAnnouncer />
  <NuxtPage />
</template>
```

> A header or footer you add around `<NuxtPage />` here appears on every page.

### 5b. One page for every URL

Create **`app/pages/[...slug].vue`**. The `[...slug]` file name matches every path, and the page asks EE which entry lives there (the `/api/resolve` route from step 4):

```vue
<script setup lang="ts">
import { Blocks } from '@dabon-dev/headless-ee-vue'
import type { Block, Entry } from '@dabon-dev/headless-ee-core'

// An EE entry with a page builder (the Fluid field)
type Page = Entry<string, { page_builder?: Block[] }>

const route = useRoute()
const { data: entry, error } = await useFetch<Page>('/api/resolve', {
  query: { path: computed(() => route.path) },
})

// No entry at this path in EE → a real 404
if (error.value) {
  throw createError({ statusCode: error.value.statusCode ?? 500, statusMessage: error.value.statusMessage, fatal: true })
}

useHead({ title: () => entry.value?.title ?? '' })
</script>

<template>
  <main v-if="entry">
    <Blocks :blocks="entry.fields.page_builder ?? []" />
  </main>
</template>
```

`<Blocks>` renders each block in the page builder with its component, in the order the editor arranged them.

### 5c. Register your blocks

Create **`app/blocks/index.ts`**. This one line finds every `app/blocks/<type>/<Name>Block.vue`:

```ts
import { blocksFromGlob } from '@dabon-dev/headless-ee-vue'

// The folder name is the EE block type: blocks/hero/HeroBlock.vue renders "hero" blocks
export const blocks = blocksFromGlob(import.meta.glob('./*/*Block.vue', { eager: true }))
```

and **`app/plugins/headless-ee.ts`** to make them available to `<Blocks>` everywhere:

```ts
import { HeadlessEE } from '@dabon-dev/headless-ee-vue'
import { blocks } from '~/blocks'

export default defineNuxtPlugin((nuxtApp) => {
  // Development aids (e.g. a placeholder for blocks without a component) are on in
  // `nuxt dev`, or when the server has ENVIRONMENT=development in its .env.
  const devAids = useState('headless-ee:dev-aids', () =>
    import.meta.dev ||
    (import.meta.server && ['dev', 'development'].includes(String(process.env.ENVIRONMENT ?? '').toLowerCase())),
  )

  nuxtApp.vueApp.use(HeadlessEE, { blocks, showMissing: devAids.value })
})
```

### 5d. Look at your homepage

Open **http://localhost:3000/**. You'll see a **red dashed box**:

> *Headless EE: no component for block type "hero"* …

That's expected: EE sent a `hero` block and the site has no component for it yet. The box is a development aid; visitors to a production site never see it. It tells you:

- that your component receives the block's data as the **`fields`** prop, e.g. `fields.hero_heading` and `fields.hero_text` (the field short names from EE)
- the two files to create, with a **starter component that already renders every field**, and a **`types.ts`**, both worked out from the block's real data

### 5e. Create the Hero block

Copy both files from the box **before saving either**: as soon as the component exists, the block is registered and the box disappears. Create **`types.ts` first**, because the component imports it. The versions below are the starter files with a little styling. First, **`app/blocks/hero/types.ts`**, which describes the fields EE sends for this block:

```ts
import type { BlockProps, RichText } from '@dabon-dev/headless-ee-core'

export type HeroProps = BlockProps<{
  hero_heading: string | null
  hero_text: RichText | null // rich text arrives as { html: '…' }
}>
```

and **`app/blocks/hero/HeroBlock.vue`**:

```vue
<script setup lang="ts">
import type { HeroProps } from './types'

defineProps<HeroProps>()
</script>

<template>
  <section class="hero">
    <!-- Text fields are plain strings (or null when empty) -->
    <h1 v-if="fields.hero_heading">{{ fields.hero_heading }}</h1>
    <!-- Rich text is { html: '…' }; v-html renders it as HTML, not as visible tags -->
    <div v-if="fields.hero_text" v-html="fields.hero_text.html" />
  </section>
</template>

<style scoped>
.hero { padding: 3rem 2rem; background: #eef2f7; border-radius: 8px; }
</style>
```

Save, and the red box becomes your Hero, showing the heading and text from EE. Edit the entry in EE, save it, and reload to see the change.

> Every future block follows the same steps: create the field group in EE, tick it in the page builder's settings, then add an `app/blocks/<short name>/` folder with a `types.ts` and a `<Name>Block.vue`.

## 6. Live Preview

When an editor clicks **Preview** in EE, Headless EE stores the **unsaved** entry under a short-lived token and shows your site's `/preview?token=…` page inside the preview pane. Your site fetches the preview with that token and renders it with the same blocks as the live page.

### 6a. Fetch a preview from EE

Create **`server/api/preview/[token].get.ts`**:

```ts
import { previewToken } from '@dabon-dev/headless-ee-core'

export default defineEventHandler(async (event) => {
  // Anything that isn't a valid token gets a 404 without asking EE
  const token = previewToken(getRouterParam(event, 'token'))
  if (!token) {
    throw createError({ statusCode: 404, statusMessage: 'Preview not found or expired' })
  }

  try {
    return await useEE(event).getPreview(token)
  } catch (error) {
    throw toH3Error(error)
  }
})
```

> It uses `useEE()` and `toH3Error()` from step 4. Your API token needs **Allow Live Preview** switched on.

### 6b. The preview page

Create **`app/pages/preview.vue`**:

```vue
<script setup lang="ts">
import { Blocks } from '@dabon-dev/headless-ee-vue'
import type { Block, Entry } from '@dabon-dev/headless-ee-core'

type Page = Entry<string, { page_builder?: Block[] }>

const route = useRoute()
const { data, error } = await useFetch<{ entry: Page }>(
  () => `/api/preview/${route.query.token ?? ''}`,
)

// Previews are temporary: keep them out of search engines
useHead({ title: () => data.value?.entry.title ?? 'Preview', meta: [{ name: 'robots', content: 'noindex' }] })
</script>

<template>
  <main v-if="data">
    <Blocks :blocks="data.entry.fields.page_builder ?? []" />
  </main>
  <main v-else-if="error">
    <p>Preview unavailable: {{ error.statusMessage }}</p>
  </main>
</template>
```

`/preview` is a real page file, so Nuxt uses it instead of `[...slug].vue` for that path.

### 6c. Allow EE to show your site

Browsers block a site from being shown inside another site's page unless it says that's allowed. Your `/preview` page has to allow your EE control panel.

Add to **`.env`**:

```bash
NUXT_FRAME_ANCESTORS=http://localhost:8000
```

This is your control panel's address **as the browser sees it**, so `localhost:8000` even when Nuxt reaches EE as `app`. In production, use your control panel's address, e.g. `https://cms.example.com`.

Add **`frameAncestors`** to `runtimeConfig` in **`nuxt.config.ts`**:

```ts
  runtimeConfig: {
    eeEndpoint: '',      // ← NUXT_EE_ENDPOINT
    eeToken: '',         // ← NUXT_EE_TOKEN
    frameAncestors: '',  // ← NUXT_FRAME_ANCESTORS
  },
```

and create **`server/middleware/frame-ancestors.ts`**, which sends the permission with the preview page:

```ts
import { frameAncestorsPolicy } from '@dabon-dev/headless-ee-core'

// Lets the EE control panel show /preview in its Live Preview pane
export default defineEventHandler((event) => {
  if (getRequestURL(event).pathname !== '/preview') return

  const { frameAncestors } = useRuntimeConfig(event)
  setResponseHeader(event, 'Content-Security-Policy', frameAncestorsPolicy(frameAncestors))
})
```

> With Multi Site Manager, list every EE address involved (the control panel's, and the site's own if it's on a different domain), separated by spaces or commas. Paths and trailing slashes are ignored, so `https://cms.example.com/admin.php` works too.

**Restart the site** to load the `.env` change: `docker compose restart` (running Node directly: stop and restart `npm run dev`).

### 6d. Try it

1. In EE, open **Entries → Pages → Home**.
2. Click **Preview**. The pane shows your Nuxt site.
3. Change the Hero heading, but **don't save**. The preview updates as you type.
4. The toolbar above the preview switches between **Mobile**, **Tablet** and **Full width**. **Open in new tab ↗** shows your unsaved changes full size; refresh that tab to see later edits.

---

## Next steps

- **More blocks:** each one is a field group in EE, ticked in the page builder, plus an `app/blocks/<short name>/` folder. Use **Grid** for repeating items inside a block, e.g. the cards in a card list.
- **More pages:** new entries in Pages appear at `/<url_title>` with no extra code.
- **The API in detail**, every setting, and fieldtype support: the add-on's Manual (**Add-Ons → Headless EE → Manual**).
- **TypeScript types for your whole site** (optional): see "Generating types" in the [README](../README.md).
