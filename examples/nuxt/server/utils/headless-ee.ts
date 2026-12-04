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
