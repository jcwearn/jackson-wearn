import { useState } from 'react'
import { type ContactFields, submitContact } from '../components/contact'
import { useDesktop } from '../desktop/desktopContext'

export interface SentMessage extends ContactFields {
  id: number
  /** `refused` is the Worker's no to a pitch, which sending again would not change. */
  status: 'sent' | 'delivered' | 'failed' | 'refused'
  sentAt: Date
}

// Browsers refuse a keepalive request over 64KB, and a character can take three
// bytes. A longer message is still sent, but needs the page to stay open.
const KEEPALIVE_CHARS = 20_000

/** The messages this visitor has sent, each shown as sent before the server has answered. */
export function useThread() {
  const [messages, setMessages] = useState<SentMessage[]>([])
  const { setPitch } = useDesktop()

  const deliver = async (message: SentMessage) => {
    const show = (status: SentMessage['status']) =>
      setMessages((all) => all.map((m) => (m.id === message.id ? { ...message, status } : m)))

    show('sent')
    // "Sent" invites the visitor to close the tab, which would cancel the
    // request without keepalive.
    const response = await submitContact(message, {
      keepalive: message.message.length < KEEPALIVE_CHARS,
    }).catch(() => null)
    if (response?.status !== 422) {
      show(response?.ok ? 'delivered' : 'failed')
      return
    }

    // The page asks before posting, so this is a page running older rules than the Worker.
    show('refused')
    const unsure = await response.json().then(
      (body: { blocked?: string }) => body.blocked === 'unsure',
      () => false,
    )
    setPitch({
      verdict: unsure ? 'unsure' : 'pitch',
      send: unsure ? () => void deliver({ ...message, notPitch: true }) : undefined,
    })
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
