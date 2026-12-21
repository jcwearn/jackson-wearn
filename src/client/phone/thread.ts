import { useState } from 'react'
import { type ContactFields, pitchVerdict, submitContact } from '../components/contact'
import { type HeldPitch, useDesktop } from '../desktop/desktopContext'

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

  // The sender's word settles a message the check is unsure of, never a plain pitch.
  const hold = (verdict: HeldPitch['verdict'], onWord: () => void) =>
    setPitch({ verdict, send: verdict === 'unsure' ? onWord : undefined })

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
    hold(unsure ? 'unsure' : 'pitch', () => void deliver({ ...message, notPitch: true }))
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

  /**
   * Calls `post`, or holds a pitch behind the popup. Call it before anything moves, so a pitch never
   * shows as sent and stays in the form.
   */
  const unlessPitch = (fields: ContactFields, post: (notPitch?: boolean) => void) => {
    const verdict = pitchVerdict(fields)
    if (verdict === 'fine') post()
    else hold(verdict, () => post(true))
  }

  return { messages, send, retry: deliver, unlessPitch }
}
