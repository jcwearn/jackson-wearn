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
