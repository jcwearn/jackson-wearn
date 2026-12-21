import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { weigh } from '../../shared/pitch'

// The real check, wrapped so that one test can break it.
vi.mock('../../shared/pitch', async (load) => {
  const actual = await load<typeof import('../../shared/pitch')>()
  return { ...actual, weigh: vi.fn(actual.weigh) }
})

const submit = vi.fn<(body: unknown) => Promise<Response>>()

beforeEach(() => {
  vi.stubGlobal('fetch', async (_: string, init?: RequestInit) =>
    submit(JSON.parse(init?.body as string)),
  )
  render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  )
  open()
})
afterEach(() => {
  vi.unstubAllGlobals()
  submit.mockReset()
})

const open = () =>
  fireEvent.click(
    within(screen.getByRole('navigation', { name: 'Main' })).getByRole('button', {
      name: 'Contact',
    }),
  )
const contact = () => within(screen.getByRole('region', { name: 'Contact' }))
const field = (name: string) => contact().getByRole('textbox', { name })
const press = (name: string | RegExp) => fireEvent.click(contact().getByRole('button', { name }))
const folder = (name: RegExp) =>
  fireEvent.click(
    within(contact().getByRole('navigation', { name: 'Mail' })).getByRole('button', { name }),
  )
const reading = () => within(contact().getByRole('group', { name: 'Message' }))

const ada = {
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  subject: 'Question about Hivemind',
  message: 'I just played a round of Hivemind.',
}
const write = (draft: Partial<typeof ada> = ada) => {
  const names = { name: 'From', email: 'Reply to', subject: 'Subject', message: 'Message' }
  for (const [key, value] of Object.entries({ ...ada, ...draft }))
    fireEvent.change(field(names[key as keyof typeof names]), { target: { value } })
}
const delivered = () => new Response('Email sent successfully!')
// What the Worker answers when Email Routing turns the mail down.
const refused = () => new Response('could not send email', { status: 500 })
const answerLater = () => {
  let answer!: (response: Response) => void
  submit.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)))
  return (response: Response) => act(async () => answer(response))
}

describe('Contact as an email client', () => {
  it('names every field, and needs all but the subject', () => {
    expect(field('From')).toBeRequired()
    expect(field('Reply to')).toBeRequired()
    expect(field('Subject')).not.toBeRequired()
    expect(field('Message')).toBeRequired()
    expect(contact().getByRole('button', { name: 'Send' })).toBeEnabled()
  })

  // The ask: the phone's feedback, on the message itself.
  it('opens the message in Sent, as sent at once and delivered when the server says so', async () => {
    const answer = answerLater()
    write()
    press('Send')

    expect(contact().getByRole('group', { name: 'Message' })).toHaveFocus()
    expect(reading().getByRole('heading')).toHaveTextContent(ada.subject)
    expect(reading().getByText('Sent')).toBeInTheDocument()
    expect(contact().getByRole('status')).toHaveTextContent('Sent')

    await answer(delivered())

    expect(reading().getByText('Delivered')).toBeInTheDocument()
    expect(contact().getByRole('status')).toHaveTextContent('Delivered')
    expect(submit.mock.calls).toEqual([[ada]])

    folder(/^New message/)
    expect(field('From')).toHaveValue(ada.name)
    expect(field('Reply to')).toHaveValue(ada.email)
    expect(field('Subject')).toHaveValue('')
    expect(field('Message')).toHaveValue('')
  })

  // The ask: a blank subject keeps the usual one, and the post says nothing about it.
  it('leaves a blank subject out of the post', () => {
    submit.mockResolvedValue(delivered())
    write({ subject: '  ' })
    press('Send')

    const { subject: _, ...fields } = ada
    expect(submit.mock.calls).toStrictEqual([[fields]])
    expect(reading().getByRole('heading')).toHaveTextContent('(no subject)')
  })

  // The ask: Not delivered, with Try again, and nothing lost.
  it.each([
    ['the server refuses it', async () => refused()],
    ['the connection is lost', () => Promise.reject(new TypeError('Failed to fetch'))],
  ])('keeps a message when %s, and sends it once more on request', async (_, fail) => {
    submit.mockImplementationOnce(fail)
    write()
    press('Send')
    expect(await reading().findByText('Not delivered')).toBeInTheDocument()
    expect(reading().getByText(ada.message)).toBeInTheDocument()

    submit.mockResolvedValueOnce(delivered())
    press('Try again')
    expect(await reading().findByText('Delivered')).toBeInTheDocument()

    expect(submit.mock.calls).toEqual([[ada], [ada]])
    expect(contact().queryByRole('button', { name: 'Try again' })).toBeNull()
  })

  // The ask: the draft and sent messages survive closing the window, and
  // nothing is stored in the browser.
  it('still has the draft and a failed message after the window is closed', async () => {
    const answer = answerLater()
    write()
    press('Send')
    folder(/^New message/)
    write({ subject: 'One more thing', message: 'Do you still ride?' })
    fireEvent.click(screen.getByRole('button', { name: 'Close Contact' }))
    await answer(refused())

    open()

    expect(field('Subject')).toHaveValue('One more thing')
    expect(field('Message')).toHaveValue('Do you still ride?')
    folder(/^Sent/)
    expect(reading().getByText(ada.message)).toBeInTheDocument()
    expect(contact().getByRole('button', { name: 'Try again' })).toBeInTheDocument()
    expect(JSON.stringify({ ...localStorage })).not.toMatch(/Ada|Hivemind|ride/)
  })

  // The ask: what the Worker would refuse is caught before it appears as sent.
  it.each([
    ['no name', { name: '' }],
    ['a blank name', { name: '  ' }],
    ['no email', { email: '' }],
    ['an email the browser alone would accept', { email: 'ada@example' }],
    ['a blank message', { message: ' \n' }],
  ])('does not send with %s', (_, draft) => {
    write(draft)
    press('Send')

    expect(submit).not.toHaveBeenCalled()
    expect(contact().getByRole('form', { name: 'New message' })).toBeInTheDocument()
  })

  it('still checks a draft that was closed and reopened', () => {
    write({ email: 'ada@example' })
    fireEvent.click(screen.getByRole('button', { name: 'Close Contact' }))
    open()

    press('Send')

    expect(submit).not.toHaveBeenCalled()
  })

  // The ask: Command and Return, or Control and Enter, sends.
  it.each([
    ['Command and Return', { metaKey: true }],
    ['Control and Enter', { ctrlKey: true }],
  ])('sends with %s', (_, modifier) => {
    submit.mockResolvedValue(delivered())
    write()

    fireEvent.keyDown(field('Message'), { key: 'Enter', ...modifier })

    expect(submit.mock.calls).toEqual([[ada]])
  })

  // The ask: a missing field is caught by either way of sending.
  it('does not send a half-written message by key', () => {
    write({ name: '' })

    fireEvent.keyDown(field('Message'), { key: 'Enter', metaKey: true })

    expect(submit).not.toHaveBeenCalled()
  })

  // Enter in a one-line header field moves on, so it cannot send by accident.
  it('moves to the next line on Enter in a header line, without sending', () => {
    write()

    fireEvent.keyDown(field('Subject'), { key: 'Enter' })

    expect(field('Message')).toHaveFocus()
    expect(submit).not.toHaveBeenCalled()
  })
})

const pitch =
  'We help businesses get seen online fast - usually within 24 hours. You choose the keywords, and we drive the right visitors straight to your site.\nCan I show you how it works?'
const unsure =
  "A few of us keep a directory of engineers' personal sites, and a listing brings more visitors to your site. Are you interested in being added?"
const alert = () => within(screen.getByRole('alertdialog'))
const refusal = (blocked: string) => Response.json({ blocked }, { status: 422 })

describe('a pitch in Contact', () => {
  // The ask: a popup that blocks the pitch from being sent.
  it('is stopped with a popup before it is sent, and stays in the form', () => {
    write({ message: pitch })
    press('Send')

    expect(screen.getByRole('alertdialog')).toHaveAccessibleName('Nice pitch')
    expect(alert().queryByRole('button', { name: /send it/ })).toBeNull()
    fireEvent.click(alert().getByRole('button', { name: 'Fair enough' }))

    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(submit).not.toHaveBeenCalled()
    expect(field('Message')).toHaveValue(pitch)
    expect(field('Subject')).toHaveValue(ada.subject)
  })

  // The ask: no legitimate message is missed.
  it("asks when unsure, and sends on the sender's word", async () => {
    submit.mockResolvedValue(delivered())
    write({ message: unsure })
    press('Send')
    fireEvent.click(alert().getByRole('button', { name: 'You got me' }))
    expect(submit).not.toHaveBeenCalled()

    press('Send')
    fireEvent.click(alert().getByRole('button', { name: 'Not a pitch, send it' }))

    expect(contact().getByRole('group', { name: 'Message' })).toHaveFocus()
    expect(await reading().findByText('Delivered')).toBeInTheDocument()
    expect(submit.mock.calls).toEqual([[{ ...ada, message: unsure, notPitch: true }]])
  })

  // Approved plan: the server's no is Not delivered, with no Try again.
  it('shows a message the server refuses as not delivered, with no way to try again', async () => {
    submit.mockResolvedValueOnce(refusal('pitch'))
    write()
    press('Send')

    expect(await screen.findByRole('alertdialog')).toHaveAccessibleName('Nice pitch')
    expect(reading().getByText('Not delivered')).toBeInTheDocument()
    expect(contact().queryByRole('button', { name: 'Try again' })).toBeNull()
  })

  it('offers to send on their word what only the server was unsure of', async () => {
    submit.mockResolvedValueOnce(refusal('unsure')).mockResolvedValueOnce(delivered())
    write()
    press('Send')
    await screen.findByRole('alertdialog')
    fireEvent.click(alert().getByRole('button', { name: 'Not a pitch, send it' }))

    expect(await reading().findByText('Delivered')).toBeInTheDocument()
    expect(submit.mock.calls).toEqual([[ada], [{ ...ada, notPitch: true }]])
  })

  // Approved plan: any error in the check delivers the message.
  it('sends when the check itself breaks', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.mocked(weigh).mockImplementationOnce(() => {
      throw new Error('pattern engine failed')
    })
    submit.mockResolvedValue(delivered())
    write({ message: pitch })
    press('Send')

    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(submit.mock.calls).toEqual([[{ ...ada, message: pitch }]])
    error.mockRestore()
  })
})
