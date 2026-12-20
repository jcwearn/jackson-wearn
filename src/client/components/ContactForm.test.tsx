import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ContactForm from './ContactForm'

afterEach(() => vi.unstubAllGlobals())

const fill = () => {
  fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Ada' } })
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'ada@example.com' } })
  fireEvent.change(screen.getByLabelText('Message'), { target: { value: 'Hello there' } })
}

describe('contact form', () => {
  it('gives every field a visible label', () => {
    render(<ContactForm />)

    expect(screen.getByRole('textbox', { name: 'Name' })).toBeRequired()
    expect(screen.getByRole('textbox', { name: 'Email' })).toBeRequired()
    expect(screen.getByRole('textbox', { name: 'Message' })).toBeRequired()
    expect(screen.getByRole('button', { name: 'Send' })).toBeEnabled()
  })

  it('posts the fields and shows the success result inline, clearing the form', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true })
    vi.stubGlobal('fetch', fetchMock)
    render(<ContactForm />)
    fill()

    fireEvent.click(screen.getByRole('button', { name: 'Send' }))

    const status = await screen.findByText('Thanks, your message was sent.')
    expect(status.closest('[aria-live="polite"]')).toBe(status)
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      name: 'Ada',
      email: 'ada@example.com',
      message: 'Hello there',
    })
    expect(screen.getByLabelText('Name')).toHaveValue('')
  })

  it('shows a failed submission inline and keeps what was typed', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }))
    render(<ContactForm />)
    fill()

    fireEvent.click(screen.getByRole('button', { name: 'Send' }))

    await waitFor(() => expect(screen.getByText(/could not be sent/i)).toBeInTheDocument())
    expect(screen.getByLabelText('Message')).toHaveValue('Hello there')
  })
})
