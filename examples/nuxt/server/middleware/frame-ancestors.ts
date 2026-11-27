// EE Live Preview frames /preview: allow the EE origins from NUXT_FRAME_ANCESTORS.
// (A runtime setting, so one build can serve different EE sites.)
export default defineEventHandler((event) => {
  if (getRequestURL(event).pathname !== '/preview') return

  const { frameAncestors } = useRuntimeConfig(event)
  setResponseHeader(event, 'Content-Security-Policy', `frame-ancestors 'self' ${frameAncestors}`)
})
