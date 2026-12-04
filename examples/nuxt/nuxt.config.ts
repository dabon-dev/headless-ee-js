// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
    compatibilityDate: '2025-07-15',
    devtools: { enabled: false },

    // Filled from .env when the server starts. Server-only: never sent to the browser.
    runtimeConfig: {
        eeEndpoint: '',     // ← NUXT_EE_ENDPOINT
        eeToken: '',        // ← NUXT_EE_TOKEN
        frameAncestors: '', // ← NUXT_FRAME_ANCESTORS
    },
})
