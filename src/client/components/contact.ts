import isEmail from 'validator/lib/isEmail'
import { type Verdict, weigh } from '../../shared/pitch'

export interface ContactFields {
  name: string
  email: string
  message: string
  subject?: string
  /** The sender's word that a message the check was unsure of is not a pitch. */
  notPitch?: boolean
}

/** Posts one message to the Worker. An `ok` response is its word that the mail went out. */
export const submitContact = (
  { name, email, message, subject, notPitch }: ContactFields,
  options?: Pick<RequestInit, 'keepalive'>,
) =>
  fetch('/form-submit', {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    // A blank subject is left out rather than posted empty.
    body: JSON.stringify({
      name,
      email,
      message,
      subject: subject || undefined,
      notPitch: notPitch || undefined,
    }),
  })

/** How the message reads before it is posted. A check that breaks holds nothing back. */
export const pitchVerdict = ({ message, subject }: ContactFields): Verdict => {
  try {
    return weigh(message, subject).verdict
  } catch (error) {
    console.error('Pitch check failed, sending', error)
    return 'fine'
  }
}

/**
 * What the Worker would refuse that `required` and `type="email"` let through:
 * blank text, and an address such as `ada@example`. Caught in the browser because
 * a message is shown as sent before the Worker sees it.
 */
export const problem = (field: string, value: string) => {
  if (field === 'email')
    return isEmail(value.trim()) ? '' : 'Enter a full email address, such as name@example.com.'
  return value.trim() ? '' : `Enter your ${field}.`
}
