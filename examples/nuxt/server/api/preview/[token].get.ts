export default defineEventHandler(async (event) => {
    try {
        return await useEE(event).getPreview(getRouterParam(event, 'token') ?? '')
    } catch (error) {
        throw toH3Error(error)
    }
})
