import { useState } from 'react'
import { type ContactFields, submitContact } from '../components/contact'

export interface SentMessage extends ContactFields {
  id: number
  status: 'sent' | 'delivered' | 'failed'
  sentAt: Date
}

// Browsers refuse a keepalive request over 64KB, and a character can take three
// bytes. A longer message is still sent, but needs the page to stay open.
const KEEPALIVE_CHARS = 20_000

/** The messages this visitor has sent, each shown as sent before the server has answered. */
export function useThread() {
  const [messages, setMessages] = useState<SentMessage[]>([])

  const deliver = async (message: SentMessage) => {
    const show = (status: SentMessage['status']) =>
      setMessages((all) => all.map((m) => (m.id === message.id ? { ...m, status } : m)))

    show('sent')
    // "Sent" invites the visitor to close the tab, which would cancel the
    // request without keepalive.
    const delivered = await submitContact(message, {
      keepalive: message.message.length < KEEPALIVE_CHARS,
    }).then(
      (response) => response.ok,
      () => false,
    )
    show(delivered ? 'delivered' : 'failed')
  }

  const send = (fields: ContactFields) => {
    const message: SentMessage = {
      ...fields,
      id: messages.length,
      status: 'sent',
      sentAt: new Date(),
    }
    setMessages((all) => [...all, message])
    void deliver(message)
  }

  return { messages, send, retry: deliver }
}
