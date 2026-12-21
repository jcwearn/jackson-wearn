import React, { useState } from 'react'
import { flushSync } from 'react-dom'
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
  const thread = useThread()

  const send = (showSent: () => void) => {
    const message = {
      name: draft.name.trim(),
      email: draft.email.trim(),
      subject: draft.subject.trim(),
      message: draft.message.trim(),
    }
    thread.unlessPitch(message, (notPitch) => {
      // The message has to be on screen before `showSent` can move to it.
      flushSync(() => {
        setOpenId(thread.messages.length)
        setFolder('sent')
        setDraft({ ...draft, subject: '', message: '' })
        thread.send({ ...message, notPitch })
      })
      showSent()
    })
  }

  const mail = {
    draft,
    setDraft,
    folder,
    setFolder,
    messages: thread.messages,
    openId,
    setOpenId,
    send,
    retry: thread.retry,
  }

  return <MailContext.Provider value={mail}>{children}</MailContext.Provider>
}
