// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },

  runtimeConfig: {
    // Server-only, set from NUXT_EE_ENDPOINT / NUXT_EE_TOKEN
    eeEndpoint: '',
    eeToken: '',
  },

  routeRules: {
    // EE Live Preview frames this page from the EE site origin
    '/preview': {
      headers: { 'Content-Security-Policy': "frame-ancestors 'self' http://localhost:8000" },
    },
  },
})
