import type {
  ApiErrorBody,
  ApiResponse,
  Entry,
  PaginationMeta,
  PreviewMeta,
  Schema,
} from './types'

export interface ClientOptions {
  /**
   * The endpoint shown on the add-on's settings page, either form:
   *   https://cms.example.com/index.php?ACT=45
   *   https://cms.example.com/api/headless_ee/v1   (with the optional .htaccess rule)
   */
  endpoint: string
  /** API token. Keep it server-side; never ship it to the browser. */
  token: string
  /** Custom fetch (tests, or frameworks that provide their own). Defaults to global fetch. */
  fetch?: typeof fetch
  /** Extra headers sent with every request. */
  headers?: Record<string, string>
}

export interface EntryOptions {
  /** How many levels of related entries to expand into full entries (0–3, default 1). */
  depth?: number
}

export interface ListOptions extends EntryOptions {
  page?: number
  perPage?: number
}

export class HeadlessEEError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message)
    this.name = 'HeadlessEEError'
  }

  get isNotFound(): boolean {
    return this.status === 404
  }
}

type Query = Record<string, string | number | undefined>

export function createClient(options: ClientOptions) {
  const doFetch = options.fetch ?? globalThis.fetch
  if (!doFetch) {
    throw new Error('No fetch implementation available; pass one in ClientOptions.fetch')
  }

  async function request<T>(route: string, query: Query = {}): Promise<T> {
    const url = buildUrl(options.endpoint, route, query)

    const response = await doFetch(url, {
      headers: { Accept: 'application/json', Authorization: `Bearer ${options.token}`, ...options.headers },
    })

    const body = await response.json().catch(() => null)

    if (!response.ok) {
      const error = (body as ApiErrorBody | null)?.error
      throw new HeadlessEEError(
        error?.status ?? response.status,
        error?.code ?? 'http_error',
        error?.message ?? `Request failed with status ${response.status}`,
      )
    }

    return body as T
  }

  return {
    /** Schema for codegen: channels, fields, field groups, blocks. */
    async getSchema(): Promise<Schema> {
      return (await request<ApiResponse<Schema>>('/schema')).data
    },

    /** One entry by channel and url_title. Throws HeadlessEEError (404) if not visible. */
    async getEntry<T extends Entry = Entry>(channel: string, urlTitle: string, opts: EntryOptions = {}): Promise<T> {
      const route = `/entries/${encodeURIComponent(channel)}/${encodeURIComponent(urlTitle)}`
      return (await request<ApiResponse<T>>(route, { depth: opts.depth })).data
    },

    /** Visible entries in a channel, newest first. */
    async listEntries<T extends Entry = Entry>(
      channel: string,
      opts: ListOptions = {},
    ): Promise<{ items: T[]; meta: PaginationMeta }> {
      const res = await request<ApiResponse<T[], PaginationMeta>>(`/entries/${encodeURIComponent(channel)}`, {
        page: opts.page,
        per_page: opts.perPage,
        depth: opts.depth,
      })
      return { items: res.data, meta: res.meta }
    },

    /** The entry at a frontend path (e.g. the current route). Throws HeadlessEEError (404) if none. */
    async resolve<T extends Entry = Entry>(path: string, opts: EntryOptions = {}): Promise<T> {
      return (await request<ApiResponse<T>>('/resolve', { path, depth: opts.depth })).data
    },

    /** An unsaved entry from EE Live Preview. Needs a token with the `preview` scope. */
    async getPreview<T extends Entry = Entry>(token: string): Promise<{ entry: T; meta: PreviewMeta }> {
      const res = await request<ApiResponse<T, PreviewMeta>>(`/preview/${encodeURIComponent(token)}`)
      return { entry: res.data, meta: res.meta }
    },
  }
}

export type HeadlessEEClient = ReturnType<typeof createClient>

/**
 * Builds the request URL for either endpoint form:
 *   ACT form:   ...index.php?ACT=45  →  ...index.php?ACT=45&route=/entries/blog/x
 *   clean form: .../api/headless_ee/v1 → .../api/headless_ee/v1/entries/blog/x
 */
export function buildUrl(endpoint: string, route: string, query: Query = {}): string {
  const url = new URL(endpoint)

  if (url.searchParams.has('ACT')) {
    url.searchParams.set('route', route)
  } else {
    url.pathname = url.pathname.replace(/\/+$/, '') + route
  }

  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) {
      url.searchParams.set(key, String(value))
    }
  }

  return url.toString()
}
