import type { AnyEntry } from '~~/types/headless-ee'

export default defineEventHandler(async (event) => {
  const { path } = getQuery(event)
  try {
    return await useEE(event).resolve<AnyEntry>(String(path ?? '/'))
  } catch (error) {
    throw toH3Error(error)
  }
})
