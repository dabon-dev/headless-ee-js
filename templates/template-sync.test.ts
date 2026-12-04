import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// The starter template is the example app without its blocks. Keep the shared files identical,
// so the guide, the template and the example never drift apart.
const shared = [
    'app/app.vue', 'app/pages/[...slug].vue', 'app/pages/preview.vue', 'app/blocks/index.ts',
    'app/plugins/headless-ee.ts', 'server/utils/headless-ee.ts', 'server/api/resolve.get.ts',
    'server/api/preview/[token].get.ts', 'server/middleware/frame-ancestors.ts',
    'nuxt.config.ts', 'tsconfig.json', '.gitignore',
]
const root = join(__dirname, '..')
const read = (dir: string, file: string) => readFileSync(join(root, dir, file), 'utf8')

describe('templates/nuxt', () => {
    it.each(shared)('%s matches examples/nuxt', (file) => {
        expect(read('templates/nuxt', file)).toBe(read('examples/nuxt', file))
    })

    it('pins TypeScript 5 (Vue needs its API to read imported block types; 7 lacks it)', () => {
        const pkg = JSON.parse(read('templates/nuxt', 'package.json'))
        expect(pkg.devDependencies.typescript).toMatch(/^\^5\./)
    })

    it('depends on the same packages as the example', () => {
        const pkg = JSON.parse(read('templates/nuxt', 'package.json'))
        const example = JSON.parse(read('examples/nuxt', 'package.json'))
        expect(pkg.dependencies).toEqual(example.dependencies)
    })
})
