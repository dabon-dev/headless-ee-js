import { HeadlessEE } from '@dabon-dev/headless-ee-vue'
import { blocks } from '~/blocks'

export default defineNuxtPlugin((nuxtApp) => {
    // Development aids (e.g. a placeholder for blocks without a component) are on in
    // `nuxt dev`, or when the server has ENVIRONMENT=development in its .env.
    const devAids = useState('headless-ee:dev-aids', () =>
        import.meta.dev ||
        (import.meta.server && ['dev', 'development'].includes(String(process.env.ENVIRONMENT ?? '').toLowerCase())),
    )

    nuxtApp.vueApp.use(HeadlessEE, { blocks, showMissing: devAids.value })
})
