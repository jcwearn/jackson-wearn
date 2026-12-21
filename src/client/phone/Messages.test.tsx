import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import reading from './open-meteo.reading.json'

const submit = vi.fn<(body: unknown) => Promise<Response>>()

beforeEach(() => {
  vi.stubGlobal('innerWidth', 390)
  vi.stubGlobal('innerHeight', 780)
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) =>
    url === '/form-submit'
      ? submit(JSON.parse(init?.body as string))
      : new Response(JSON.stringify(reading)),
  )
  render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  )
  tap('Messages')
})
afterEach(() => {
  vi.unstubAllGlobals()
  submit.mockReset()
})

const tap = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const type = (name: string, value: string) =>
  fireEvent.change(screen.getByRole('textbox', { name }), { target: { value } })
const ada = { name: 'Ada', email: 'ada@example.com', message: 'Hello there' }
const write = ({ name, email, message } = ada) => {
  type('Name', name)
  type('Email', email)
  type('Message', message)
}
// What the Worker answers when Email Routing turns the mail down.
const refused = () => new Response('could not send email', { status: 500 })

describe('Messages on the phone', () => {
  // The ask: the button should only appear after a message has been typed.
  it('offers Send only once a message is typed', () => {
    const button = () => screen.queryByRole('button', { name: 'Send' })

    expect(button()).toBeNull()
    type('Message', ' \n')
    expect(button()).toBeNull()
    type('Message', 'Hi')
    expect(button()).toBeInTheDocument()
  })

  // The ask: say so if sending fails, keep what was typed, and offer another
  // try that does not send it twice.
  it.each([
    ['the server refuses it', async () => refused()],
    ['the connection is lost', () => Promise.reject(new TypeError('Failed to fetch'))],
  ])('keeps a message when %s, and sends it once more on request', async (_, fail) => {
    submit.mockImplementationOnce(fail)
    write()
    tap('Send')
    expect(await screen.findByText('Not delivered')).toBeInTheDocument()
    expect(screen.getByText('Hello there')).toBeInTheDocument()
    expect(submit).toHaveBeenCalledTimes(1)

    submit.mockResolvedValueOnce(new Response('Email sent successfully!'))
    tap('Try again')
    expect(await screen.findByText('Delivered')).toBeInTheDocument()

    expect(submit.mock.calls).toEqual([[ada], [ada]])
    expect(screen.getAllByText('Hello there')).toHaveLength(1)
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull()
  })

  // The ask: what the Worker would refuse is caught before it appears as sent.
  it.each([
    ['no name', { ...ada, name: '' }],
    ['a blank name', { ...ada, name: '  ' }],
    ['no email', { ...ada, email: '' }],
    ['an email the browser alone would accept', { ...ada, email: 'ada@example' }],
  ])('does not send with %s', (_, fields) => {
    write(fields)
    tap('Send')

    expect(submit).not.toHaveBeenCalled()
    expect(screen.queryByText('Sent')).toBeNull()
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveValue('Hello there')
  })

  // The ask: a failure must not lose the message. "Sent" shows before the answer,
  // so the visitor may have gone back to the home screen by then.
  it('still has a message that failed after the visitor left the app', async () => {
    let answer!: (response: Response) => void
    submit.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)))
    write()
    tap('Send')
    tap('Back')
    await act(async () => answer(refused()))

    tap('Messages')

    expect(screen.getByText('Hello there')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
  })
})

describe('a pitch in Messages', () => {
  const pitch =
    'We help businesses get seen online fast - usually within 24 hours. You choose the keywords, and we drive the right visitors straight to your site.\nCan I show you how it works?'

  // The ask: the popup stops it before it is sent.
  it('is stopped with a popup, and stays in the form', () => {
    write({ ...ada, message: pitch })
    tap('Send')

    expect(screen.getByRole('alertdialog')).toHaveAccessibleName('Nice pitch')
    expect(submit).not.toHaveBeenCalled()
    expect(screen.queryByText('Sent')).toBeNull()
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveValue(pitch)
  })

  // The ask: no legitimate message is missed.
  it("asks when unsure, and sends on the sender's word", async () => {
    const message =
      "A few of us keep a directory of engineers' personal sites, and a listing brings more visitors to your site. Are you interested in being added?"
    submit.mockResolvedValue(new Response('Email sent successfully!'))
    write({ ...ada, message })
    tap('Send')
    tap('Not a pitch, send it')

    expect(await screen.findByText('Delivered')).toBeInTheDocument()
    expect(submit.mock.calls).toEqual([[{ ...ada, message, notPitch: true }]])
  })

  // Approved plan: the server's no is Not delivered, with no Try again.
  it('shows a message the server refuses as not delivered, with no way to try again', async () => {
    submit.mockResolvedValueOnce(Response.json({ blocked: 'pitch' }, { status: 422 }))
    write()
    tap('Send')

    expect(await screen.findByRole('alertdialog')).toHaveAccessibleName('Nice pitch')
    expect(screen.getByText('Not delivered')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull()
  })
})
