export default defineNuxtConfig({
    compatibilityDate: '2025-07-15',
    devtools: { enabled: false },
    runtimeConfig: {
        // Server-only: never sent to the browser.
        eeEndpoint: '', // ← NUXT_EE_ENDPOINT
        eeToken: '',    // ← NUXT_EE_TOKEN
        frameAncestors: '',
    },
})