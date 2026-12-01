// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },

  // Lets a production build run alongside `nuxt dev` (which uses .nuxt)
  buildDir: process.env.NUXT_BUILD_DIR || '.nuxt',

  // A separate Vite cache per build dir, so two dev servers (e.g. one per EE site) don't clash
  vite: {
    cacheDir: process.env.NUXT_BUILD_DIR ? `node_modules/.cache/vite-${process.env.NUXT_BUILD_DIR.replace(/\W/g, '')}` : undefined,
  },

  runtimeConfig: {
    // Server-only, set from NUXT_EE_ENDPOINT / NUXT_EE_TOKEN
    eeEndpoint: '',
    eeToken: '',
    // Origins allowed to frame /preview (EE CP and the EE site that serves Live Preview),
    // space-separated. Set from NUXT_FRAME_ANCESTORS.
    frameAncestors: 'http://localhost:8000',
  },
})
