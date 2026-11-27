import type { AnyEntry } from '~~/types/headless-ee'

export default defineEventHandler(async (event) => {
  try {
    return await useEE(event).getPreview<AnyEntry>(getRouterParam(event, 'token') ?? '')
  } catch (error) {
    throw toH3Error(error)
  }
})
