import React, { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { IoCreateOutline, IoPaperPlaneOutline } from 'react-icons/io5'
import Compose from './Compose'
import type { SentMessage } from '../phone/thread'
import { useMail } from './mailContext'
import SentFolder from './SentFolder'
import { STATUS_WORDS } from './statusWords'
import './mail.css'

/** The latest change of status, to read out. A window opened again says nothing. */
function useAnnouncement(messages: SentMessage[]) {
  const statuses = messages.map((m) => m.status)
  const [heard, setHeard] = useState({ statuses, words: '', count: 0 })
  if (statuses.join() !== heard.statuses.join()) {
    const changed = statuses.findIndex((status, i) => status !== heard.statuses[i])
    setHeard({ statuses, words: STATUS_WORDS[statuses[changed]], count: heard.count + 1 })
  }
  return heard
}

/** The Contact window: an email to Jackson and a folder of what has been sent. */
const MailWindow: React.FC = () => {
  const { draft, folder, setFolder, messages, send } = useMail()
  const reader = useRef<HTMLDivElement>(null)
  const announcement = useAnnouncement(messages)

  const sendAndRead = () => {
    // The message has to be on screen before it can take focus.
    flushSync(send)
    reader.current?.focus({ preventScroll: true })
  }

  return (
    <div className="jw-mail">
      <div className="jw-mail-app">
        <nav className="jw-mail-nav" aria-label="Mail">
          <button
            type="button"
            aria-current={folder === 'new' || undefined}
            onClick={() => setFolder('new')}
          >
            <IoCreateOutline size={16} aria-hidden="true" />
            New message
            {folder !== 'new' && (draft.subject.trim() || draft.message.trim()) && (
              <small className="jw-mail-draft">Draft</small>
            )}
          </button>
          <button
            type="button"
            aria-current={folder === 'sent' || undefined}
            onClick={() => setFolder('sent')}
          >
            <IoPaperPlaneOutline size={16} aria-hidden="true" />
            Sent
            {messages.length > 0 && <small>{messages.length}</small>}
          </button>
          {folder === 'sent' && messages.length > 0 && <p>Kept until you reload.</p>}
        </nav>
        {folder === 'new' ? <Compose onSend={sendAndRead} /> : <SentFolder reader={reader} />}
      </div>
      <p className="sr-only" role="status">
        {/* A new node each time, so the same word twice is read twice. */}
        <span key={announcement.count}>{announcement.words}</span>
      </p>
    </div>
  )
}

export default MailWindow
