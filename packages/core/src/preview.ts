/*
 * Helpers for the frontend's /preview route, the page EE's Live Preview pane frames.
 */

/**
 * Content-Security-Policy value that lets the EE control panel frame your /preview page:
 *
 *   setResponseHeader(event, 'Content-Security-Policy', frameAncestorsPolicy(config.frameAncestors))
 *
 * `origins` is the control panel's origin(s), e.g. "https://cms.example.com", as a list or
 * a string separated by spaces or commas (handy for an env variable). Paths and trailing
 * slashes are dropped, and anything that isn't an http(s) URL is ignored, so a typo can't
 * produce a broken header. Your own origin ('self') is always allowed.
 */
export function frameAncestorsPolicy(origins: string | readonly string[] | null | undefined): string {
  const list = typeof origins === 'string' ? origins.split(/[\s,]+/) : (origins ?? [])
  const allowed = new Set<string>()

  for (const entry of list) {
    const value = entry.trim()
    if (!value) continue
    try {
      const url = new URL(value)
      if (url.protocol === 'http:' || url.protocol === 'https:') allowed.add(url.origin)
    } catch {
      // not a URL: ignore
    }
  }

  return ["frame-ancestors 'self'", ...allowed].join(' ')
}

/**
 * The preview token from a route or query value (a string, an array of them, or missing),
 * or null when it isn't a valid token, so you can show "preview unavailable" without asking EE.
 */
export function previewToken(value: unknown): string | null {
  const token = Array.isArray(value) ? value[0] : value
  return typeof token === 'string' && /^[a-f0-9]{64}$/.test(token) ? token : null
}
