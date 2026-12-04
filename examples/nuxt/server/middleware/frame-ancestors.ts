// Lets the EE control panel show /preview in its Live Preview pane
export default defineEventHandler((event) => {
    if (getRequestURL(event).pathname !== '/preview') return

    const { frameAncestors } = useRuntimeConfig(event)
    setResponseHeader(event, 'Content-Security-Policy', `frame-ancestors 'self' ${frameAncestors}`)
})
