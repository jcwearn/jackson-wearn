import { expect, vi } from 'vitest'
import worker from '../index'
// Typed against the stub rather than 'cloudflare:email', deliberately. tsc does
// not know about vitest's resolve.alias, so importing the module specifier here
// would resolve to the real @cloudflare/workers-types declaration -- which has
// no `raw` property, because the real EmailMessage does not expose what it was
// constructed with. The stub is what actually runs under test, so it is what
// the assertions should be typed against. index.ts still typechecks against
// the real types, which is the half that matters.
import type { EmailMessage } from './cloudflare-email'

/**
 * Plain vitest against stubbed bindings -- see vitest.config.ts for why this is
 * not @cloudflare/vitest-pool-workers.
 *
 * The Worker's Env is `{ send }` and `{ limit }` plus three strings, so the fake
 * below is the whole of it. `cloudflare:email` is aliased to a stub that records
 * its constructor arguments, which is what makes the MIME assertions possible.
 */

export const SENDER = 'form@wearn.dev'
export const RECIPIENT = 'contact@wearn.dev'
const ORIGIN = 'https://jacksonwearn.com'

type Sent = EmailMessage

export function makeEnv(over: { limit?: boolean; send?: () => Promise<void> } = {}) {
  const sent: Sent[] = []
  const send = vi.fn(async (msg: Sent) => {
    sent.push(msg)
    if (over.send) await over.send()
  })
  const limit = vi.fn(async () => ({ success: over.limit ?? true }))
  return {
    env: {
      CONTACT_INBOX: { send },
      RATE_LIMITER: { limit },
      SENDER_ADDRESS: SENDER,
      RECIPIENT_ADDRESS: RECIPIENT,
      ALLOWED_ORIGINS: `${ORIGIN},https://www.jacksonwearn.com`,
    },
    send,
    limit,
    sent,
  }
}

type Opts = {
  method?: string
  origin?: string | null
  ip?: string | null
  body?: unknown
  ct?: string | null
  host?: string
}

export function call(env: ReturnType<typeof makeEnv>['env'], path = '/form-submit', o: Opts = {}) {
  const headers = new Headers()
  if (o.origin !== null) headers.set('Origin', o.origin ?? ORIGIN)
  if (o.ip !== null) headers.set('CF-Connecting-IP', o.ip ?? '203.0.113.5')
  if (o.ct !== null) headers.set('content-type', o.ct ?? 'application/json')

  const init: RequestInit = { method: o.method ?? 'POST', headers }
  if (o.body !== undefined) init.body = typeof o.body === 'string' ? o.body : JSON.stringify(o.body)

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return worker.fetch(
    new Request(`https://${o.host ?? 'jacksonwearn.com'}${path}`, init),
    env as any,
  )
}

export const valid = { name: 'Ada', email: 'ada@example.com', message: 'Hello' }

/**
 * mimetext writes headers as RFC 2047 encoded-words, so the raw MIME carries
 * `Subject: =?utf-8?B?SmFja3Nvbi4uLg==?=` rather than readable text. Decoding
 * keeps the assertions legible instead of comparing base64 blobs -- and records
 * that the encoding happens at all, which is not obvious from the Worker source.
 */
export function decodeHeaders(raw: string): string {
  return raw.replace(/=\?utf-8\?B\?([^?]*)\?=/gi, (_, b64) =>
    Buffer.from(b64, 'base64').toString('utf8'),
  )
}

/** The body as a mail reader shows it: decoded, with LF line breaks. */
export function readBody(raw: string): string {
  const [headers, body] = raw.split('\r\n\r\n')
  expect(headers).toContain('Content-Transfer-Encoding: base64')
  return Buffer.from(body, 'base64').toString('utf8').replaceAll('\r\n', '\n')
}
