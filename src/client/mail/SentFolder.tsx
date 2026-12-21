import React from 'react'
import {
  IoAlertCircle,
  IoCheckmarkDoneOutline,
  IoCheckmarkOutline,
  IoPaperPlaneOutline,
} from 'react-icons/io5'
import type { SentMessage } from '../phone/thread'
import { useMail } from './mailContext'
import { STATUS_WORDS } from './statusWords'

const icons = {
  sent: IoCheckmarkOutline,
  delivered: IoCheckmarkDoneOutline,
  failed: IoAlertCircle,
  refused: IoAlertCircle,
}

const Status: React.FC<{ status: SentMessage['status'] }> = ({ status }) => {
  const Icon = icons[status]
  return (
    // A refusal looks like any other failure.
    <span className="jw-mail-state" data-state={status === 'refused' ? 'failed' : status}>
      <Icon size={14} aria-hidden="true" />
      {STATUS_WORDS[status]}
    </span>
  )
}

const Time: React.FC<{ at: Date }> = ({ at }) => (
  <time dateTime={at.toISOString()}>
    {at.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
  </time>
)

const subjectOf = (message: SentMessage) => message.subject || '(no subject)'

const SentFolder: React.FC<{ reader: React.RefObject<HTMLDivElement | null> }> = ({ reader }) => {
  const { messages, openId, setOpenId, retry } = useMail()
  const open = messages.find((m) => m.id === openId)
  const undelivered = open?.status === 'failed' || open?.status === 'refused'

  return (
    <div className="jw-mail-sent" role="group" aria-label="Sent">
      {!open ? (
        <div className="jw-mail-none">
          <IoPaperPlaneOutline size={28} aria-hidden="true" />
          <p>Nothing sent yet.</p>
        </div>
      ) : (
        <>
          <ul className="jw-mail-list" aria-label="Sent messages">
            {[...messages].reverse().map((message) => (
              <li key={message.id}>
                <button
                  type="button"
                  aria-current={message.id === open.id || undefined}
                  onClick={() => setOpenId(message.id)}
                >
                  <b>{subjectOf(message)}</b>
                  <Time at={message.sentAt} />
                  <em>{message.message}</em>
                  <Status status={message.status} />
                </button>
              </li>
            ))}
          </ul>
          {/* Keyed, so another message starts at its top. */}
          <div
            key={open.id}
            ref={reader}
            className="jw-mail-read"
            role="group"
            aria-label="Message"
            tabIndex={0}
          >
            {/* Above the subject, so Try again is in view in the smallest window. */}
            {undelivered && (
              <div className="jw-mail-fail">
                <Status status={open.status} />
                {open.status === 'failed' && (
                  <button
                    type="button"
                    className="jw-button jw-button-small"
                    onClick={() => {
                      // The button goes away with the failure.
                      reader.current?.focus({ preventScroll: true })
                      retry(open)
                    }}
                  >
                    Try again
                  </button>
                )}
              </div>
            )}
            <h3 className="jw-serif">{subjectOf(open)}</h3>
            <div className="jw-mail-meta">
              <i aria-hidden="true">{Array.from(open.name)[0].toUpperCase()}</i>
              <div>
                <p>
                  {open.name} <span>&lt;{open.email}&gt;</span>
                </p>
                <p>To Jackson Wearn</p>
              </div>
              <div className="jw-mail-when">
                <Time at={open.sentAt} />
                {!undelivered && <Status status={open.status} />}
              </div>
            </div>
            <p className="jw-mail-copy">{open.message}</p>
          </div>
        </>
      )}
    </div>
  )
}

export default SentFolder
