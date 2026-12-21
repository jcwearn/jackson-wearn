import { EmailMessage } from 'cloudflare:email'
import { createMimeMessage } from 'mimetext/browser'
import validator from 'validator'
import { weigh } from '../shared/pitch'

interface Env {
  CONTACT_INBOX: { send: (msg: EmailMessage) => Promise<void> }
  RATE_LIMITER: { limit: (opts: { key: string }) => Promise<{ success: boolean }> }
  /** Sender address. Must be on a domain verified in Cloudflare Email Routing. */
  SENDER_ADDRESS: string
  /** Where submissions are delivered. Must match the send_email binding's destination. */
  RECIPIENT_ADDRESS: string
  /** Comma-separated origins allowed to post here, e.g. "https://jacksonwearn.com". */
  ALLOWED_ORIGINS: string
}

const PATH = '/form-submit'

const DEFAULT_SUBJECT = 'Jackson Wearn Form Submission'
const SUBJECT_CHARS = 100

/**
 * The only hostnames that may send mail.
 *
 * Preview URLs (<alias>-jackson-wearn.<subdomain>.workers.dev) serve this same
 * Worker with the same bindings, from outside the jacksonwearn.com zone where
 * no WAF or zone rule can see them. Answering /form-submit there would reopen
 * the second front door that workers_dev: false closed for cf-worker-email. A
 * preview can show the site; it cannot send.
 */
const MAIL_HOSTS = new Set(['jacksonwearn.com', 'www.jacksonwearn.com'])

/**
 * The rate limiter keys on the client IP, not the path.
 *
 * Keying on the path meant one shared bucket for every visitor, so a single
 * sender could exhaust the quota and every genuine submission after that got a
 * 429. CF-Connecting-IP is set by Cloudflare's edge and cannot be spoofed by
 * the client. If it were ever absent the fallback is a shared bucket, which
 * degrades to the old behaviour rather than to no limit at all.
 */
function rateLimitKey(request: Request): string {
  return request.headers.get('CF-Connecting-IP') ?? 'unknown'
}

function isAllowedOrigin(request: Request, env: Env): boolean {
  const allowed = env.ALLOWED_ORIGINS.split(',')
    .map((o) => o.trim())
    .filter(Boolean)
  const origin = request.headers.get('Origin')

  // Same-origin form posts from the site itself do not always carry an Origin
  // header. Absent is allowed; present and unrecognised is not.
  if (!origin) return true
  return allowed.includes(origin)
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname, hostname } = new URL(request.url)

    if (pathname !== PATH || !MAIL_HOSTS.has(hostname)) {
      return new Response('Not found', { status: 404 })
    }

    if (!isAllowedOrigin(request, env)) {
      return new Response('Forbidden', { status: 403 })
    }

    const { success } = await env.RATE_LIMITER.limit({ key: rateLimitKey(request) })

    if (!success) {
      return new Response(`429 Failure – rate limit exceeded for ${pathname}`, { status: 429 })
    }

    return await submitHandler(request, env)
  },
}

export interface FormData {
  name: string
  email: string
  message: string
  subject?: string
  notPitch?: boolean
}

/** The visitor's subject as one header line, or nothing. Cut by code point, so a cut cannot halve an emoji. */
function subjectLine(subject: unknown): string {
  const line =
    typeof subject === 'string' ? subject.replace(/[\r\n\u2028\u2029]+/g, ' ').trim() : ''
  return Array.from(line).slice(0, SUBJECT_CHARS).join('')
}

/** A check that breaks lets the message through: a pitch is cheaper to get than a person is to lose. */
function weighOrDeliver(message: string, subject: string) {
  try {
    return weigh(message, subject)
  } catch (e) {
    console.error('Pitch check failed, delivering', e)
    return null
  }
}

async function submitHandler(request: Request, env: Env): Promise<Response> {
  if (request.method === 'POST') {
    try {
      const contentType = request.headers.get('content-type') || ''
      if (!contentType.includes('application/json')) {
        return new Response('Invalid content type', { status: 400 })
      }

      const data = (await request.json()) as FormData

      const name = data.name.trim()
      const email = validator.normalizeEmail(data.email.trim()) || ''
      const message = data.message.trim()

      if (!name || !email || !message) {
        return new Response('Missing required fields', { status: 400 })
      }

      if (!validator.isEmail(email)) {
        return new Response('Invalid email address', { status: 400 })
      }

      // Weighed as it will be mailed, so nothing cut or trimmed afterwards can hide a pitch.
      const subject = subjectLine(data.subject)
      // The page asks the same question, but a script never loads the page.
      const weighed = weighOrDeliver(message, subject)
      // The sender's word settles a message the check is unsure of, never a plain pitch.
      const vouched = weighed?.verdict === 'unsure' && data.notPitch === true
      if (weighed && weighed.verdict !== 'fine' && !vouched) {
        // Score and signs only: a misread person's words and address stay out of the logs.
        console.log(`Refused as ${weighed.verdict}: ${weighed.score}, ${weighed.signs.join(' ')}`)
        return Response.json({ blocked: weighed.verdict }, { status: 422 })
      }

      const msg = createMimeMessage()
      msg.setSender({ name: 'jacksonwearn.com', addr: env.SENDER_ADDRESS })
      msg.setRecipient(env.RECIPIENT_ADDRESS)
      msg.setSubject(subject || DEFAULT_SUBJECT)

      // Unescaped, because plain text shows an escape as typed. An HTML part would
      // render the visitor's fields, so escape them there if one is ever added.
      const flag = vouched
        ? '\n\nThe form flagged this as a possible pitch. The sender says it is not.'
        : ''
      const text = `Contact Form Submission\n\nName: ${name}\nEmail: ${email}\nMessage: ${message}${flag}`

      // base64 because mimetext otherwise labels the body 7bit, which allows only
      // ASCII and lines up to 998 bytes: a mail server may rewrite a curly quote
      // or a long paragraph. It encodes nothing itself, and RFC 2045 wants CRLF
      // line breaks inside and base64 lines of at most 76 characters.
      msg.addMessage({
        contentType: 'text/plain',
        encoding: 'base64',
        data: msg.toBase64(text.replace(/\r?\n/g, '\r\n')).replace(/.{76}/g, '$&\r\n'),
      })

      const emailMessage = new EmailMessage(env.SENDER_ADDRESS, env.RECIPIENT_ADDRESS, msg.asRaw())

      try {
        await env.CONTACT_INBOX.send(emailMessage)
        return new Response('Email sent successfully!')
      } catch (e) {
        return new Response((e as Error).message, { status: 500 })
      }
    } catch {
      return new Response('Error processing request', { status: 400 })
    }
  }

  return new Response('Only POST requests are supported', { status: 405 })
}
