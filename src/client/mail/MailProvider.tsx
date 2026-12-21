import React, { useState } from 'react'
import { useThread } from '../phone/thread'
import { type Draft, type Folder, MailContext } from './mailContext'

const empty: Draft = { name: '', email: '', subject: '', message: '' }

/**
 * Held above the windows, since closing one unmounts it. Memory only: nothing a
 * visitor writes is stored in the browser.
 */
export const MailProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [draft, setDraft] = useState(empty)
  const [folder, setFolder] = useState<Folder>('new')
  const [openId, setOpenId] = useState(0)
  // By message id, which useThread counts up from zero.
  const [sentAt, setSentAt] = useState<Date[]>([])
  const thread = useThread()

  const send = () => {
    setSentAt([...sentAt, new Date()])
    setOpenId(thread.messages.length)
    setFolder('sent')
    setDraft({ ...draft, subject: '', message: '' })
    thread.send({
      name: draft.name.trim(),
      email: draft.email.trim(),
      subject: draft.subject.trim(),
      message: draft.message.trim(),
    })
  }

  const mail = {
    draft,
    setDraft,
    folder,
    setFolder,
    messages: thread.messages.map((m) => ({ ...m, sentAt: sentAt[m.id] })),
    openId,
    setOpenId,
    send,
    retry: thread.retry,
  }

  return <MailContext.Provider value={mail}>{children}</MailContext.Provider>
}
