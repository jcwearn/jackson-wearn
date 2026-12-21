import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { weigh } from '../shared/pitch'
import { call, makeEnv, readBody, valid } from './test/harness'

// The real check, wrapped so that one test can break it.
vi.mock('../shared/pitch', async (load) => {
  const actual = await load<typeof import('../shared/pitch')>()
  return { ...actual, weigh: vi.fn(actual.weigh) }
})

const log = vi.spyOn(console, 'log')
const error = vi.spyOn(console, 'error')
beforeEach(() => {
  log.mockImplementation(() => {})
  error.mockImplementation(() => {})
})
afterEach(() => {
  log.mockReset()
  error.mockReset()
})

// The ask: the wording of three pitches that reached the inbox, none of which says SEO.
const PITCHES = [
  'We help businesses get seen online fast - usually within 24 hours. You choose the keywords, and we drive the right visitors straight to your site.\nCan I show you how it works?',
  "If you could appear first every time someone searched for your product or service - would you take that spot?\n\nThat's exactly what we do. It's quick to set up (under 24 hours), and you'll start seeing visitors right away.\nWould you like me to send you more information?",
  'We make it easy for your business to be seen first and chosen first. You pick the keywords, and we put your banner at the top of search results - usually live within 24 hours.\n\nNo contracts, no long setup - just traffic and visibility.\nWould you like me to prepare a few keyword options for your business?',
]

// A sales move about visitors, with nothing that marks it plainly.
const UNSURE =
  "A few of us keep a directory of engineers' personal sites, and a listing brings more visitors to your site. Are you interested in being added?"

const post = async (body: object) => {
  const { env, sent } = makeEnv()
  const res = await call(env, '/form-submit', { body: { ...valid, ...body } })
  return { res, sent }
}

describe('a search or traffic pitch', () => {
  // The ask: the server refuses it too, and it never reaches the inbox.
  it.each(PITCHES)('is refused and not mailed: %s', async (message) => {
    const { res, sent } = await post({ message })

    expect(res.status).toBe(422)
    expect(await res.json()).toEqual({ blocked: 'pitch' })
    expect(sent).toHaveLength(0)
  })

  it('is refused when the selling is in the subject', async () => {
    const { res } = await post({ subject: 'SEO for your site', message: 'Can I send you a quote?' })

    expect(res.status).toBe(422)
  })

  // The ask: "I never want to receive emails about SEO". Bug: signs of a real person matched what
  // sellers write about the reader, their customers or their own offer, and each of these was mailed.
  it.each([
    'Hi, I love your site, but it deserves more traffic. We can drive visitors straight to your site. Can I show you how it works?',
    'We can get your site a position on the first page of Google within 24 hours.',
    'When someone is looking for a developer in Atlanta, your site should come up first. We can make that happen within 24 hours.',
    'We have an opening for one more client this month, and we can put your site at the top of Google. Can I send you the plan?',
    'Do you need a website that brings more visitors? We offer a free audit and our budget packages start at $99. Shall I send one?',
    'Our team plays a role in helping your business get found online first. We can show results within a week, guaranteed.',
  ])('is refused when it borrows the words of a real person: %s', async (message) => {
    const { res, sent } = await post({ message })

    expect(res.status).toBe(422)
    expect(await res.json()).toEqual({ blocked: 'pitch' })
    expect(sent).toHaveLength(0)
  })

  // Bug: the subject was weighed before it was trimmed, so padding hid it from the check.
  it('is refused when padding comes before the subject that sells', async () => {
    const subject = `${' '.repeat(100)}SEO for your site`
    const { res, sent } = await post({ subject, message: 'Can I send you a quote?' })

    expect(res.status).toBe(422)
    expect(sent).toHaveLength(0)
  })

  // Approved plan: no one can send a plain pitch on their own word.
  it("is refused even on the sender's word", async () => {
    const { res, sent } = await post({ message: PITCHES[0], notPitch: true })

    expect(res.status).toBe(422)
    expect(await res.json()).toEqual({ blocked: 'pitch' })
    expect(sent).toHaveLength(0)
  })

  // Approved plan: a refusal is visible in the logs without keeping what was said, or by whom.
  it('logs the score and signs of a refusal, never the words, name or email', async () => {
    await post({ name: 'Grace Hopper', email: 'grace@example.org', message: PITCHES[0] })

    expect(log.mock.calls).toEqual([[expect.stringMatching(/^Refused as pitch: \d+, [a-z -]+$/)]])
    expect(log.mock.calls[0][0]).not.toMatch(/Grace|Hopper|example\.org|businesses|straight/i)
  })
})

describe('a message the check is unsure of', () => {
  it('is refused until the sender vouches for it', async () => {
    const { res, sent } = await post({ message: UNSURE })

    expect(res.status).toBe(422)
    expect(await res.json()).toEqual({ blocked: 'unsure' })
    expect(sent).toHaveLength(0)
  })

  // The ask: no legitimate message is missed. Approved plan: the mail says it was flagged.
  it("is mailed on the sender's word, and the mail says it was flagged", async () => {
    const { res, sent } = await post({ message: UNSURE, notPitch: true })

    expect(res.status).toBe(200)
    expect(readBody(sent[0].raw)).toContain(
      `Message: ${UNSURE}\n\nThe form flagged this as a possible pitch. The sender says it is not.`,
    )
  })

  // The ask: "I never want to receive emails about SEO". A seller can write the same loose words as a
  // real person, so they may earn a question but never a delivery on their own.
  it('is still not mailed unasked when a seller borrows loose wording', async () => {
    const message =
      'We help shops that are busy and need a website get your business seen first on Google. Can I show you how?'
    const { res, sent } = await post({ message })

    expect(res.status).toBe(422)
    expect(await res.json()).toEqual({ blocked: 'unsure' })
    expect(sent).toHaveLength(0)
  })
})

describe('a real message', () => {
  // The ask: "I don't want to miss legit contact submissions".
  it.each([
    "Hello Jackson, I'm with a talent agency. A client of ours makes SEO software and needs a staff backend engineer who knows Go and high-volume crawling. Fully remote. Shall I send the job description?",
    "I read on your resume that you built a pipeline from Kafka into OpenSearch. How did you handle reindexing without downtime? We're hitting the same problem.",
  ])('is mailed as written: %s', async (message) => {
    const { res, sent } = await post({ message, notPitch: true })

    expect(res.status).toBe(200)
    expect(readBody(sent[0].raw).endsWith(`Message: ${message}`)).toBe(true)
  })
})

// Approved plan: "Hiring, your work or asking for help takes points off, and always leaves a way
// through." Both were once refused outright.
it.each([
  'Hi Jackson, I came across your site and the first thing I saw was the little desktop. It made me smile. Our team is looking for a front end developer in Boston. Would you be open to a quick chat?',
  'Hi Jackson, I run a plumbing company in Boston and want a new website so we get found online. My budget is around $3,000. Do you have 15 minutes this week to talk?',
  // The same, with "I" left out after "and".
  'Hi Jackson, I run a small dental practice in Boston and want a website that shows up on Google. What do you charge per month? Do you have 15 minutes this week?',
  "Hi Jackson, I run a small agency that helps restaurants get found online, and I came across your site. We're growing and need a front end developer. Would you be open to a quick chat?",
])("can always be sent on the sender's word: %s", async (message) => {
  const { res, sent } = await post({ message, notPitch: true })

  expect(res.status).toBe(200)
  expect(sent).toHaveLength(1)
})

// Approved plan: losing a person costs more than receiving a pitch.
it('mails the message when the check itself breaks', async () => {
  const broken = new Error('pattern engine failed')
  vi.mocked(weigh).mockImplementationOnce(() => {
    throw broken
  })

  const { res, sent } = await post({ message: PITCHES[0] })

  expect(res.status).toBe(200)
  expect(sent).toHaveLength(1)
  expect(error).toHaveBeenCalledWith('Pitch check failed, delivering', broken)
})
