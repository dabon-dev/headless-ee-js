import { previewToken } from '@dabon-dev/headless-ee-core'

export default defineEventHandler(async (event) => {
    const token = previewToken(getRouterParam(event, 'token'))
    if (!token) {
        throw createError({ statusCode: 404, statusMessage: 'Preview not found or expired' })
    }

    try {
        return await useEE(event).getPreview(token)
    } catch (error) {
        throw toH3Error(error)
    }
})
