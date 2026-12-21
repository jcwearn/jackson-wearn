import React, { useLayoutEffect, useRef } from 'react'
import { IoSend } from 'react-icons/io5'
import isEmail from 'validator/lib/isEmail'
import { type Draft, useMail } from './mailContext'

const sendKey = () => (/Mac|iPhone|iPad/.test(navigator.platform) ? '\u2318 Return' : 'Ctrl Enter')

/**
 * What the Worker would refuse that `required` and `type="email"` let through:
 * blank text, and an address such as `ada@example`. The same rule as Messages on
 * the phone.
 */
const problem = (field: keyof Draft, value: string) => {
  if (field === 'email')
    return isEmail(value.trim()) ? '' : 'Enter a full email address, such as name@example.com.'
  return value.trim() ? '' : `Enter your ${field}.`
}

const Compose: React.FC<{ onSend: () => void }> = ({ onSend }) => {
  const { draft, setDraft } = useMail()
  const form = useRef<HTMLFormElement>(null)

  // From the draft, not from typing: a draft restored with the window has to be
  // checked too. An empty field is left to `required`, whose wording the browser
  // translates.
  useLayoutEffect(() => {
    for (const name of ['name', 'email', 'message'] as const) {
      const field = form.current!.elements.namedItem(name) as HTMLInputElement
      field.setCustomValidity(draft[name] && problem(name, draft[name]))
    }
  }, [draft])

  const field = (name: keyof Draft) => ({
    name,
    value: draft[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setDraft({ ...draft, [name]: e.target.value }),
  })

  const handleKeyDown = (e: React.KeyboardEvent<HTMLFormElement>) => {
    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
    if (e.metaKey || e.ctrlKey) {
      e.preventDefault()
      e.currentTarget.requestSubmit()
    } else if (e.target instanceof HTMLInputElement) {
      // Enter in a one-line field would otherwise submit a half-written message.
      e.preventDefault()
      const fields = [...e.currentTarget.querySelectorAll<HTMLElement>('input, textarea')]
      fields[fields.indexOf(e.target) + 1].focus()
    }
  }

  return (
    <form
      ref={form}
      className="jw-mail-compose"
      aria-label="New message"
      onKeyDown={handleKeyDown}
      onSubmit={(e) => {
        e.preventDefault()
        onSend()
      }}
    >
      <div className="jw-mail-row">
        <span>To</span>
        <span className="jw-mail-to">
          <img src="/profile.jpg" alt="" />
          Jackson Wearn
        </span>
      </div>
      <div className="jw-mail-from">
        <label className="jw-mail-row">
          <span>From</span>
          <input {...field('name')} autoComplete="name" placeholder="Your name" required />
        </label>
        <label className="jw-mail-row">
          <span>Reply to</span>
          <input
            {...field('email')}
            type="email"
            autoComplete="email"
            placeholder="Your email"
            required
          />
        </label>
      </div>
      <label className="jw-mail-row jw-mail-subject">
        <span>Subject</span>
        <input {...field('subject')} maxLength={100} autoComplete="off" />
      </label>
      <textarea
        {...field('message')}
        className="jw-mail-text"
        aria-label="Message"
        placeholder="Say hello, ask about a project, or tell me what you are building."
        required
      />
      <div className="jw-mail-bar">
        <button type="submit" className="jw-button jw-button-small">
          <IoSend aria-hidden="true" />
          Send
        </button>
        <span>or press {sendKey()}</span>
      </div>
    </form>
  )
}

export default Compose
