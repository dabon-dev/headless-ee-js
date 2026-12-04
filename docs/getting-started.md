# Getting started: your Nuxt website

This guide builds a Nuxt website for an ExpressionEngine site running **Headless EE**. By the end it:

- shows your EE pages, with each block rendered by your own Vue component
- shows unsaved changes in EE's **Live Preview** as editors type

It starts from the **Headless EE starter for Nuxt**, which already contains everything that connects a website to EE. You add your EE details and your blocks.

## Before you start

- **ExpressionEngine with Headless EE**, and the **"Your first block"** steps from the add-on's Manual (**Add-Ons → Headless EE → Manual**) done. They create a **Hero** block, a **Pages** channel with a **Home** entry, the settings and an API token.
- **Docker**, to run the website. Or **Node.js 22+** if you'd rather run Nuxt directly (see the note in step 1).

Throughout this guide, EE's control panel is at `http://localhost:8000` and the website at `http://localhost:3000`. Use your own addresses.

---

## 1. Create the website

The website is its own project, in its own folder, running in its own Docker container: you don't need Node.js on your computer. In a new, empty folder, e.g. `~/code/my-site`, create two files.

**`Dockerfile`**:

```
FROM node:22-bookworm-slim

# Run as the image's "node" user, so files npm creates belong to you
USER node
WORKDIR /app

# Wait until a Nuxt app has been created and installed, then start its dev server
CMD ["sh", "-c", "until [ -x node_modules/.bin/nuxt ]; do sleep 2; done; exec npm run dev -- --host 0.0.0.0"]
```

The container starts empty and waits. As soon as the website is installed in the folder, it starts Nuxt's development server by itself. `--host 0.0.0.0` lets your browser reach the server from outside the container.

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
    name: my-ee_default   # EE's Docker network, from Headless EE → Settings → API
    external: true        # it belongs to the EE project, which must be running
```

**The `networks` part** is for EE running in Docker on the same computer: the website's server fetches content from EE, and joining EE's network lets it reach EE by name. Headless EE's **Settings** page shows the network name, under **Endpoint for a website in Docker**. If EE runs anywhere else, e.g. on a server, delete the `networks` lines.

Start the container and install the website from the starter:

```bash
docker compose up -d
docker compose exec nuxt npx --yes nuxi@latest init . --template gh:dabon-dev/headless-ee-js/templates/nuxt --packageManager npm --no-gitInit --no-modules --force
```

`--force` lets `nuxi` use a folder that isn't empty; your two files stay. From now on, `docker compose up -d` starts the site straight away, and changes to its files show up immediately. Run npm commands with `docker compose exec nuxt npm <command>`, and see the site's output and errors with `docker compose logs -f nuxt`.

> **Running Node directly instead?** Skip the two files and run `npx nuxi@latest init my-site --template gh:dabon-dev/headless-ee-js/templates/nuxt --packageManager npm --no-gitInit`, then `cd my-site`. Start the site with `npm run dev`, and leave out `docker compose exec nuxt` from commands in this guide.

## 2. Connect it to EE

The website reads its EE details from `.env`. Copy the example:

```bash
cp .env.example .env
```

and fill it in from **Headless EE → Settings → API** and **API Tokens**:

```bash
NUXT_EE_ENDPOINT=http://app/index.php?ACT=40
NUXT_EE_TOKEN=hee_paste_your_token_here
NUXT_FRAME_ANCESTORS=http://localhost:8000
```

| Variable | Value |
|---|---|
| `NUXT_EE_ENDPOINT` | Where the website's **server** reaches EE's API. Website in Docker next to EE: the **Endpoint for a website in Docker**, e.g. `http://app/index.php?ACT=40`. Anything else (Node directly, or EE on a server): the **Endpoint**. |
| `NUXT_EE_TOKEN` | Your API token (`hee_…`), with **Allow Live Preview** on |
| `NUXT_FRAME_ANCESTORS` | Your control panel's address **as your browser sees it**. It lets Live Preview show the site. |

> **Why does Docker need a different endpoint?** Inside a container, `localhost` means the container itself, so `localhost:8000` doesn't reach EE. The website's server reaches EE by its name on the Docker network (`app`) instead. Your browser keeps using `localhost`, which is why `NUXT_FRAME_ANCESTORS` stays `http://localhost:8000`.

Load the settings with `docker compose restart`. `.env` holds your token, so the starter's `.gitignore` keeps it out of git.

## 3. Check it

Open **http://localhost:3000/api/resolve?path=/**

You should see your Home entry as JSON, without needing a token in the browser: the website's server added it. If not, the error says what's wrong:

- **500 "NUXT_EE_ENDPOINT or NUXT_EE_TOKEN is empty"**: `.env` is missing or wasn't loaded. Check the file, then `docker compose restart`.
- **502 "Headless EE request failed"**: the website can't reach EE. The real cause is in `docker compose logs nuxt`. Usually `NUXT_EE_ENDPOINT` is wrong (step 2), or the network name doesn't match (step 1).
- **401**: the token is wrong. **404**: no live entry at that path.

## 4. Render your first block

### 4a. Look at your homepage

Open **http://localhost:3000/**. You'll see a **red dashed box**:

> *Headless EE: no component for block type "hero"* …

That's expected: EE sent a `hero` block, and the website has no component for it yet. The box is a development aid; visitors to a production site never see it. It tells you:

- that your component receives the block's data as the **`fields`** prop, e.g. `fields.hero_heading` and `fields.hero_text` (the field short names from EE)
- the two files to create, with a **starter component that already renders every field**, and a **`types.ts`**, both worked out from the block's real data

### 4b. Create the Hero block

Every block type has a folder named after its short name: `app/blocks/hero/`. The website finds these folders by itself; there's nothing to register.

Copy both files from the box **before saving either**: as soon as the component exists, the box disappears. Create **`types.ts` first**, because the component imports it. The versions below are the starter files with a little styling.

**`app/blocks/hero/types.ts`** describes the fields EE sends for this block:

```ts
import type { BlockProps, RichText } from '@dabon-dev/headless-ee-core'

export type HeroProps = BlockProps<{
  hero_heading: string | null
  hero_text: RichText | null // rich text arrives as { html: '…' }
}>
```

**`app/blocks/hero/HeroBlock.vue`**:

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

> Every future block follows the same steps: create the field group in EE, tick it in the page builder's settings, then add an `app/blocks/<short name>/` folder using the red box's suggestions.

## 5. Live Preview

The starter already has everything Live Preview needs. Try it:

1. In EE, open **Entries → Pages → Home**.
2. Click **Preview**. The pane shows your website.
3. Change the Hero heading, but **don't save**. The preview updates as you type.
4. The toolbar above the preview switches between **Mobile**, **Tablet** and **Full width**. **Open in new tab ↗** shows your unsaved changes full size; refresh that tab to see later edits.

**How it works:** when an editor clicks Preview, Headless EE stores the unsaved entry under a short-lived token and shows your website's `/preview?token=…` page inside the pane. The website fetches the entry with that token and renders it with the same blocks as the live page.

---

## What's in the starter

| File | What it does |
|---|---|
| `nuxt.config.ts` | Declares `eeEndpoint`, `eeToken` and `frameAncestors` in `runtimeConfig`. Nuxt fills them from `NUXT_EE_ENDPOINT`, `NUXT_EE_TOKEN` and `NUXT_FRAME_ANCESTORS`, on the server only, so the token never reaches the browser. |
| `server/utils/headless-ee.ts` | The API client (`useEE()`), and `toH3Error()`, which turns API errors into matching HTTP errors and logs the real cause when EE can't be reached |
| `server/api/resolve.get.ts` | `/api/resolve?path=…`: the EE entry at a website path |
| `server/api/preview/[token].get.ts` | `/api/preview/<token>`: the unsaved entry for Live Preview |
| `server/middleware/frame-ancestors.ts` | Sends `Content-Security-Policy: frame-ancestors` with `/preview`, so the control panel may show it |
| `app/pages/[...slug].vue` | Every page: asks `/api/resolve` which entry lives at the URL, renders its page builder with `<Blocks>`, and returns a real 404 when there's none |
| `app/pages/preview.vue` | The Live Preview page (`noindex`) |
| `app/blocks/index.ts` | Registers every `app/blocks/<type>/<Name>Block.vue` by its folder name |
| `app/plugins/headless-ee.ts` | Makes the blocks available to `<Blocks>`, and switches on the development placeholder in `nuxt dev` (or with `ENVIRONMENT=development`) |
| `package.json` | Nuxt, the two Headless EE packages, and **TypeScript 5**, which Vue needs to read the types blocks import from `types.ts` |

The page builder field is called `page_builder` in these files, as in "Your first block". If yours has another short name, change it in both pages.

**Adding Headless EE to an existing Nuxt site?** Install the packages (`npm install @dabon-dev/headless-ee-core @dabon-dev/headless-ee-vue` and `npm install -D typescript@^5`), then copy the files above from [`templates/nuxt`](../templates/nuxt). Use TypeScript **5**: version 7 doesn't provide the API Vue's compiler uses, and blocks fail with *"Failed to load TypeScript"* or *"No fs option provided to `compileScript`"*.

## Next steps

- **More blocks:** each one is a field group in EE, ticked in the page builder, plus an `app/blocks/<short name>/` folder. Use **Grid** for repeating items inside a block, e.g. the cards in a card list.
- **More pages:** new entries in Pages appear at `/<url_title>` with no extra code.
- **The API in detail**, every setting, and fieldtype support: the add-on's Manual (**Add-Ons → Headless EE → Manual**).
- **TypeScript types for your whole site** (optional): see "Generating types" in the [README](../README.md).
