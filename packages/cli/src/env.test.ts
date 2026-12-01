import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseEnv, resolveCredentials } from './env'

describe('parseEnv', () => {
  it('reads KEY=value lines, quotes and comments', () => {
    expect(parseEnv('# c\nA=1\nB="two words"\nexport C=x # note\nD=http://h/index.php?ACT=46\nbad line')).toEqual({
      A: '1', B: 'two words', C: 'x', D: 'http://h/index.php?ACT=46',
    })
  })
})

describe('resolveCredentials', () => {
  const dir = (content?: string) => {
    const d = mkdtempSync(join(tmpdir(), 'hee-'))
    if (content !== undefined) writeFileSync(join(d, '.env'), content)
    return d
  }

  it('uses NUXT_EE_* from ./.env in a Nuxt project', () => {
    const d = dir('NUXT_EE_ENDPOINT=http://cms/index.php?ACT=1\nNUXT_EE_TOKEN=abc\n')
    const res = resolveCredentials({}, {}, d)
    expect(res).toMatchObject({ endpoint: 'http://cms/index.php?ACT=1', token: 'abc', source: join(d, '.env') })
  })

  it('prefers flags, then the environment, then .env', () => {
    const d = dir('HEADLESS_EE_ENDPOINT=file\nHEADLESS_EE_TOKEN=file\n')
    expect(resolveCredentials({ endpoint: 'flag' }, { HEADLESS_EE_TOKEN: 'env' }, d)).toMatchObject({ endpoint: 'flag', token: 'env' })
    expect(resolveCredentials({}, {}, d)).toMatchObject({ endpoint: 'file', token: 'file' })
  })

  it('returns nothing when there is no config', () => {
    expect(resolveCredentials({}, {}, dir())).toMatchObject({ endpoint: undefined, token: undefined })
  })
})
