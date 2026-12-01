import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/** Minimal .env parser: KEY=value lines, optional quotes, # comments. */
export function parseEnv(text: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/)
    if (!m) continue
    let value = m[2]
    if (/^(['"]).*\1$/.test(value)) {
      value = value.slice(1, -1)
    } else {
      value = value.replace(/\s+#.*$/, '')
    }
    out[m[1]] = value
  }
  return out
}

function readEnvFile(dir: string): Record<string, string> {
  try {
    return parseEnv(readFileSync(join(dir, '.env'), 'utf8'))
  } catch {
    return {}
  }
}

/**
 * Endpoint and token from, in order: flags, the shell environment, then ./.env.
 * Accepts HEADLESS_EE_* and, for Nuxt projects, NUXT_EE_ENDPOINT / NUXT_EE_TOKEN.
 */
export function resolveCredentials(
  flags: { endpoint?: string; token?: string },
  env: Record<string, string | undefined>,
  cwd: string,
): { endpoint?: string; token?: string; source: string } {
  const file = readEnvFile(cwd)
  const pick = (key: 'ENDPOINT' | 'TOKEN') =>
    env[`HEADLESS_EE_${key}`] || env[`NUXT_EE_${key}`] || file[`HEADLESS_EE_${key}`] || file[`NUXT_EE_${key}`] || undefined

  const endpoint = flags.endpoint ?? pick('ENDPOINT')
  const token = flags.token ?? pick('TOKEN')
  const usedFile = (!flags.endpoint && !env.HEADLESS_EE_ENDPOINT && !env.NUXT_EE_ENDPOINT && !!(file.HEADLESS_EE_ENDPOINT || file.NUXT_EE_ENDPOINT))

  return { endpoint, token, source: usedFile ? join(cwd, '.env') : 'flags/environment' }
}
