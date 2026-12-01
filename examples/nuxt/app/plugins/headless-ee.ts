import { HeadlessEE } from '@headless-ee/vue'
import { blocks } from '../blocks'

/**
 * Development aids (e.g. the missing-block placeholder) are on when ENVIRONMENT is
 * "dev"/"development" in the server's environment (.env / docker env_file), or when
 * running `nuxt dev`. Read at runtime, so a production container can switch it on with
 * a restart, no rebuild. The server decides and passes the result to the browser
 * (useState), so both always agree.
 */
export default defineNuxtPlugin((nuxtApp) => {
  const devAids = useState('headless-ee:dev-aids', () =>
    import.meta.dev ||
    // Only the server reads the environment; the browser gets the server's answer
    (import.meta.server && ['dev', 'development'].includes(String(process.env.ENVIRONMENT ?? '').trim().toLowerCase())),
  )

  nuxtApp.vueApp.use(HeadlessEE, { blocks, showMissing: devAids.value })
})
