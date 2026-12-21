import { createContext, useContext } from 'react'
import type { SentMessage } from '../phone/thread'

export type Folder = 'new' | 'sent'

export interface Draft {
  name: string
  email: string
  subject: string
  message: string
}

export interface MailMessage extends SentMessage {
  sentAt: Date
}

/** What outlives the Contact window: the draft, what was sent and where the visitor was. */
export interface Mail {
  draft: Draft
  setDraft: (draft: Draft) => void
  folder: Folder
  setFolder: (folder: Folder) => void
  /** Oldest first. */
  messages: MailMessage[]
  openId: number
  setOpenId: (id: number) => void
  send: () => void
  retry: (message: MailMessage) => void
}

export const MailContext = createContext<Mail | null>(null)

export function useMail(): Mail {
  const mail = useContext(MailContext)
  if (!mail) throw new Error('useMail needs a MailProvider above it')
  return mail
}
