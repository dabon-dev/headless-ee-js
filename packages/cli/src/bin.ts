#!/usr/bin/env node
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { createClient, HeadlessEEError } from '@headless-ee/core'
import { generateTypes } from './generate'

const USAGE = `Usage: headless-ee codegen [options]

Generates TypeScript types from your Headless EE schema.

Options:
  --endpoint <url>   API endpoint from Add-Ons → Headless EE → Settings
                     (default: $HEADLESS_EE_ENDPOINT)
  --token <token>    API token with the "read" scope (default: $HEADLESS_EE_TOKEN)
  --out <file>       Output file (default: headless-ee.d.ts)
  -h, --help         Show this help`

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

  const endpoint = values.endpoint ?? process.env.HEADLESS_EE_ENDPOINT
  const token = values.token ?? process.env.HEADLESS_EE_TOKEN
  if (!endpoint || !token) {
    console.error('Missing --endpoint/--token (or HEADLESS_EE_ENDPOINT/HEADLESS_EE_TOKEN).\n')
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
