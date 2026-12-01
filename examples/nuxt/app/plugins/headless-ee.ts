import { HeadlessEE } from '@headless-ee/vue'
import { blocks } from '../blocks'

export default defineNuxtPlugin((nuxtApp) => {
  // import.meta.dev is set the same on server and browser, so the missing-block
  // placeholder shows in development and never in production
  nuxtApp.vueApp.use(HeadlessEE, { blocks, showMissing: import.meta.dev })
})
