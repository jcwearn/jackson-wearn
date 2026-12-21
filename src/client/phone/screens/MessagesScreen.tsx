import React, { useLayoutEffect, useRef, useState } from 'react'
import { IoArrowUp } from 'react-icons/io5'
import isEmail from 'validator/lib/isEmail'
import type { useThread } from '../thread'

const empty = { name: '', email: '', message: '' }

/**
 * What the Worker would refuse that `required` and `type="email"` let through:
 * blank text, and an address such as `ada@example`. Caught here because the
 * message is shown as sent before the Worker sees it.
 */
const problem = (field: string, value: string) => {
  if (field === 'email')
    return isEmail(value.trim()) ? '' : 'Enter a full email address, such as name@example.com.'
  return value.trim() ? '' : `Enter your ${field}.`
}

/** The contact form as a text thread: an invitation, then a compose box at the bottom. */
const MessagesScreen: React.FC<{ thread: ReturnType<typeof useThread> }> = ({
  thread: { messages, send, retry },
}) => {
  const [draft, setDraft] = useState(empty)
  const log = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (messages.length > 0) log.current?.lastElementChild?.scrollIntoView({ block: 'nearest' })
  }, [messages.length])

  // The pressed button goes away, and on a phone the keyboard would stay up over
  // the message. Focus on the thread closes it and leaves a keyboard user there.
  const showThread = () => log.current?.focus({ preventScroll: true })

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    // An empty field is left to `required`, whose wording the browser translates.
    e.target.setCustomValidity(value && problem(name, value))
    setDraft({ ...draft, [name]: value })
  }

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    send({ ...draft, message: draft.message.trim() })
    setDraft(empty)
    showThread()
  }

  return (
    <div className="jwm-messages">
      <div className="jwm-thread" role="log" aria-label="Conversation" tabIndex={-1} ref={log}>
        <div className="jwm-contact">
          <img src="/profile.jpg" alt="" />
          Jackson
        </div>
        <p className="jwm-bubble">
          Say hello, ask about a project, or tell me what you are building.
        </p>
        {messages.map((message) => (
          <React.Fragment key={message.id}>
            <p className="jwm-bubble jwm-bubble-mine">{message.message}</p>
            {message.status === 'failed' ? (
              <p className="jwm-receipt jw-error">
                Not delivered
                <button
                  type="button"
                  onClick={() => {
                    void retry(message)
                    showThread()
                  }}
                >
                  Try again
                </button>
              </p>
            ) : (
              <p className="jwm-receipt">{message.status === 'sent' ? 'Sent' : 'Delivered'}</p>
            )}
          </React.Fragment>
        ))}
      </div>
      <form className="jwm-compose" onSubmit={handleSubmit}>
        <div className="jwm-group">
          <label className="jwm-field">
            <span>Name</span>
            <input
              name="name"
              value={draft.name}
              onChange={handleChange}
              autoComplete="name"
              required
            />
          </label>
          <label className="jwm-field">
            <span>Email</span>
            <input
              type="email"
              name="email"
              value={draft.email}
              onChange={handleChange}
              autoComplete="email"
              required
            />
          </label>
        </div>
        <div className="jwm-message" data-text={draft.message}>
          <textarea
            name="message"
            aria-label="Message"
            placeholder="Message"
            rows={1}
            value={draft.message}
            onChange={handleChange}
            required
          />
          {draft.message.trim() && (
            <button type="submit" className="jwm-send" aria-label="Send">
              <IoArrowUp aria-hidden="true" />
            </button>
          )}
        </div>
      </form>
    </div>
  )
}

export default MessagesScreen
