import { createClient, HeadlessEEError, type HeadlessEEClient } from '@dabon-dev/headless-ee-core'
import type { H3Event } from 'h3'

let client: HeadlessEEClient | undefined

/** Server-only Headless EE client; the token never reaches the browser. */
export function useEE(event: H3Event): HeadlessEEClient {
    if (!client) {
        const { eeEndpoint, eeToken } = useRuntimeConfig(event)
        client = createClient({ endpoint: eeEndpoint, token: eeToken })
    }
    return client
}

/** Turns Headless EE API errors into matching HTTP errors (404 stays 404). */
export function toH3Error(error: unknown) {
    if (error instanceof HeadlessEEError) {
        return createError({ statusCode: error.status, statusMessage: error.message })
    }
    return createError({ statusCode: 502, statusMessage: 'Headless EE request failed' })
}
