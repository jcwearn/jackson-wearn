import { describe, expect, it } from 'vitest'
import file from '../../public/_headers?raw'

// The ask: the site opens in a frame on jacksonwearn.com and its own worker
// previews, and nowhere else. A policy with a typo or a wildcard too many still
// builds and deploys, and only shows up as an empty Browser window or as another
// site framing this one.
//
// jsdom does not enforce frame-ancestors, so this reads the file as Cloudflare
// does and applies the policy as a browser does: scheme, then host, with `*.`
// standing for one or more labels.

/** Every header the file gives a path. All the rules that match it apply. */
const headersFor = (path: string) => {
  const headers = new Headers()
  let applies = false
  for (const line of file.split('\n')) {
    if (line.trim() === '' || line.startsWith('#')) continue
    if (/^\s/.test(line)) {
      const colon = line.indexOf(':')
      if (applies) headers.append(line.slice(0, colon).trim(), line.slice(colon + 1).trim())
    } else {
      applies = line.endsWith('*') ? path.startsWith(line.slice(0, -1)) : path === line
    }
  }
  return headers
}

const mayFrame = (page: string, path: string) => {
  const policy = headersFor(path).get('content-security-policy') ?? ''
  const sources = /frame-ancestors ([^;,]*)/.exec(policy)?.[1].trim().split(/\s+/)
  if (!sources) return true // With no policy, any page may.

  const { protocol, hostname } = new URL(page)
  return sources.some((source) => {
    if (source === '*') return true
    const [scheme, host] = source.split('//')
    if (scheme !== protocol) return false
    return host.startsWith('*.') ? hostname.endsWith(host.slice(1)) : hostname === host
  })
}

describe('who may frame the site', () => {
  it.each([
    ['the site itself', 'https://jacksonwearn.com', true],
    ['its www name', 'https://www.jacksonwearn.com', true],
    [
      'a branch preview',
      'https://inf-allow-self-framing-58ce-jackson-wearn.jacksonwearn.workers.dev',
      true,
    ],
    ['another site', 'https://example.com', false],
    ['a look-alike name', 'https://jacksonwearn.com.example.com', false],
    ['a preview in another account', 'https://jackson-wearn.someone-else.workers.dev', false],
    ['another jacksonwearn.com subdomain', 'https://clock.jacksonwearn.com', false],
    ['the site without TLS', 'http://jacksonwearn.com', false],
  ])('%s (%s): %s', (_who, page, allowed) => {
    for (const path of ['/', '/portfolio', '/resume', '/porchfest/']) {
      expect(mayFrame(page, path), path).toBe(allowed)
    }
  })

  // It cannot name another site, so a browser that honored it would refuse the
  // pages listed above.
  it('sends no X-Frame-Options', () => {
    expect(headersFor('/').get('x-frame-options')).toBeNull()
  })
})
