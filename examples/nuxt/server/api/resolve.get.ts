export default defineEventHandler(async (event) => {
    const { path } = getQuery(event)
    try {
        return await useEE(event).resolve(String(path ?? '/'))
    } catch (error) {
        throw toH3Error(error)
    }
})
