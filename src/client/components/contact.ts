import isEmail from 'validator/lib/isEmail'

export interface ContactFields {
  name: string
  email: string
  message: string
  subject?: string
}

/** Posts one message to the Worker. An `ok` response is its word that the mail went out. */
export const submitContact = (
  { name, email, message, subject }: ContactFields,
  options?: Pick<RequestInit, 'keepalive'>,
) =>
  fetch('/form-submit', {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    // A blank subject is left out rather than posted empty.
    body: JSON.stringify({ name, email, message, subject: subject || undefined }),
  })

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
