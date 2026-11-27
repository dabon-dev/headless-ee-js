import { HeadlessEE } from '@headless-ee/vue'
import { blocks } from '../blocks'

export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.use(HeadlessEE, { blocks })
})
