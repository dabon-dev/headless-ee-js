import { describe, expect, it, vi } from 'vitest'
import { buildUrl, createClient, HeadlessEEError } from './client'

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

describe('buildUrl', () => {
  it('puts the route in a query param for ACT endpoints', () => {
    const url = new URL(buildUrl('http://cms.test/index.php?ACT=45', '/entries/blog/x', { depth: 0 }))
    expect(url.pathname).toBe('/index.php')
    expect(url.searchParams.get('ACT')).toBe('45')
    expect(url.searchParams.get('route')).toBe('/entries/blog/x')
    expect(url.searchParams.get('depth')).toBe('0')
  })

  it('appends the route to the path for clean endpoints', () => {
    expect(buildUrl('http://cms.test/api/headless_ee/v1/', '/schema')).toBe('http://cms.test/api/headless_ee/v1/schema')
  })

  it('skips undefined query values and encodes paths', () => {
    const url = new URL(buildUrl('http://cms.test/index.php?ACT=1', '/resolve', { path: '/a b?c', depth: undefined }))
    expect(url.searchParams.get('path')).toBe('/a b?c')
    expect(url.searchParams.has('depth')).toBe(false)
  })
})

describe('createClient', () => {
  it('sends the bearer token and unwraps data', async () => {
    const fetch = vi.fn(async () => json({ data: { type: 'entry', title: 'Home' }, meta: {} }))
    const client = createClient({ endpoint: 'http://cms.test/index.php?ACT=45', token: 'secret', fetch })

    const entry = await client.resolve('/')

    expect(entry.title).toBe('Home')
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit]
    expect(new URL(url).searchParams.get('route')).toBe('/resolve')
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer secret')
  })

  it('returns items and pagination meta for lists', async () => {
    const meta = { page: 2, per_page: 1, total: 2, total_pages: 2 }
    const fetch = vi.fn(async () => json({ data: [{ type: 'entry' }], meta }))
    const client = createClient({ endpoint: 'http://cms.test/index.php?ACT=1', token: 't', fetch })

    const res = await client.listEntries('pages', { page: 2, perPage: 1 })

    expect(res.items).toHaveLength(1)
    expect(res.meta).toEqual(meta)
    const url = new URL(fetch.mock.calls[0][0] as unknown as string)
    expect(url.searchParams.get('per_page')).toBe('1')
  })

  it('throws HeadlessEEError with the API error code', async () => {
    const fetch = vi.fn(async () =>
      json({ error: { status: 404, code: 'path_not_found', message: 'No entry at /x.' } }, 404),
    )
    const client = createClient({ endpoint: 'http://cms.test/index.php?ACT=1', token: 't', fetch })

    const err = await client.resolve('/x').catch((e) => e)

    expect(err).toBeInstanceOf(HeadlessEEError)
    expect(err.code).toBe('path_not_found')
    expect(err.isNotFound).toBe(true)
  })

  it('handles non-JSON error responses', async () => {
    const fetch = vi.fn(async () => new Response('<html>502</html>', { status: 502 }))
    const client = createClient({ endpoint: 'http://cms.test/index.php?ACT=1', token: 't', fetch })

    const err = await client.getSchema().catch((e) => e)

    expect(err).toBeInstanceOf(HeadlessEEError)
    expect(err.status).toBe(502)
    expect(err.code).toBe('http_error')
  })
})
