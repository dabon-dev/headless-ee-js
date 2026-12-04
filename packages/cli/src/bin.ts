#!/usr/bin/env node
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { createClient, HeadlessEEError } from '@dabon-dev/headless-ee-core'
import { resolveCredentials } from './env'
import { generateTypes } from './generate'

const USAGE = `Usage: headless-ee codegen [options]

Generates TypeScript types from your Headless EE schema.

Options:
  --endpoint <url>   API endpoint from Add-Ons → Headless EE → Settings
  --token <token>    An API token (Add-Ons → Headless EE → API Tokens)
  --out <file>       Output file (default: headless-ee.d.ts)
  -h, --help         Show this help

Without --endpoint/--token, these are read from the environment or a .env file in
the current folder: HEADLESS_EE_ENDPOINT / HEADLESS_EE_TOKEN, or NUXT_EE_ENDPOINT /
NUXT_EE_TOKEN (so a Nuxt project's existing .env just works).`

async function main(argv: string[]): Promise<number> {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      endpoint: { type: 'string' },
      token: { type: 'string' },
      out: { type: 'string', default: 'headless-ee.d.ts' },
      help: { type: 'boolean', short: 'h' },
    },
  })

  if (values.help || positionals[0] !== 'codegen') {
    console.log(USAGE)
    return values.help ? 0 : 1
  }

  const { endpoint, token, source } = resolveCredentials(values, process.env, process.cwd())
  if (!endpoint || !token) {
    console.error(`Missing endpoint or token: none in flags, the environment or ${resolve('.env')}.\n`)
    console.error(USAGE)
    return 1
  }

  const schema = await createClient({ endpoint, token }).getSchema()

  if (schema.errors.length) {
    console.error('The content model has problems that must be fixed in EE first:')
    for (const error of schema.errors) console.error(`  • ${error}`)
    return 1
  }

  const out = resolve(values.out!)
  await mkdir(dirname(out), { recursive: true })
  await writeFile(out, generateTypes(schema))

  const blocks = Object.keys(schema.field_groups).length
  console.log(`✔ Wrote ${out}`)
  if (source !== 'flags/environment') console.log(`  using endpoint/token from ${source}`)
  console.log(`  ${schema.channels.length} channel(s), ${Object.keys(schema.fields).length} field(s), ${blocks} field group(s) · site ${schema.site}`)
  return 0
}

main(process.argv.slice(2)).then(
  (code) => process.exit(code),
  (error) => {
    if (error instanceof HeadlessEEError) {
      console.error(`Headless EE API error ${error.status} (${error.code}): ${error.message}`)
    } else {
      console.error(error instanceof Error ? error.message : error)
    }
    process.exit(1)
  },
)
