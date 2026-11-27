// Proxies /api/ee/<route> to the Headless EE API, adding the bearer token server-side.
export default defineEventHandler(async (event) => {
  const { eeEndpoint, eeToken } = useRuntimeConfig(event)
  const route = '/' + (getRouterParam(event, 'route') ?? '')
  const query = getQuery(event)

  const url = new URL(eeEndpoint)
  url.searchParams.set('route', route)
  for (const [key, value] of Object.entries(query)) {
    url.searchParams.set(key, String(value))
  }

  try {
    return await $fetch(url.toString(), { headers: { Authorization: `Bearer ${eeToken}` } })
  } catch (error: any) {
    throw createError({
      statusCode: error?.response?.status ?? 502,
      statusMessage: error?.data?.error?.message ?? 'Headless EE request failed',
    })
  }
})
