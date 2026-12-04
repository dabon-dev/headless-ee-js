import { describe, expect, it } from 'vitest'
import { frameAncestorsPolicy, previewToken } from './preview'

describe('frameAncestorsPolicy', () => {
  it('allows self plus each control panel origin', () => {
    expect(frameAncestorsPolicy('https://cms.example.com')).toBe("frame-ancestors 'self' https://cms.example.com")
    expect(frameAncestorsPolicy('https://cms.example.com, http://localhost:8000')).toBe(
      "frame-ancestors 'self' https://cms.example.com http://localhost:8000",
    )
    expect(frameAncestorsPolicy(['https://a.example.com', 'https://b.example.com'])).toBe(
      "frame-ancestors 'self' https://a.example.com https://b.example.com",
    )
  })

  it('reduces URLs to origins and drops anything else', () => {
    expect(frameAncestorsPolicy('https://cms.example.com/admin.php?/cp/ https://cms.example.com/ ftp://x.com nonsense')).toBe(
      "frame-ancestors 'self' https://cms.example.com",
    )
  })

  it('still returns a valid policy when nothing is configured', () => {
    expect(frameAncestorsPolicy('')).toBe("frame-ancestors 'self'")
    expect(frameAncestorsPolicy(undefined)).toBe("frame-ancestors 'self'")
  })
})

describe('previewToken', () => {
  const token = 'a'.repeat(64)

  it('accepts a token from a route or query value', () => {
    expect(previewToken(token)).toBe(token)
    expect(previewToken([token, 'other'])).toBe(token)
  })

  it('rejects anything else', () => {
    for (const value of [undefined, null, '', 'abc', 'A'.repeat(64), token + 'a', `../${token}`, 42]) {
      expect(previewToken(value)).toBeNull()
    }
  })
})
