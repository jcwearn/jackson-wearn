import React, { useState } from 'react'

type ResultType = 'success' | 'error'

export interface ContactFields {
  name: string
  email: string
  message: string
}

/** Posts one message to the Worker. An `ok` response is its word that the mail went out. */
export const submitContact = (
  { name, email, message }: ContactFields,
  options?: Pick<RequestInit, 'keepalive'>,
) =>
  fetch('/form-submit', {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, message }),
  })

export function useContactForm() {
  const [formData, setFormData] = useState<ContactFields>({
    name: '',
    email: '',
    message: '',
  })

  const [result, setResult] = useState<{ message: string; type: ResultType } | null>(null)

  const [loading, setLoading] = useState(false)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    setResult(null)

    try {
      const response = await submitContact(formData)

      if (response.ok) {
        setResult({ message: 'Thanks, your message was sent.', type: 'success' })
        setFormData({ name: '', email: '', message: '' })
      } else {
        setResult({ message: 'Your message could not be sent. Please try again.', type: 'error' })
      }
    } catch {
      setResult({
        message: 'Something went wrong sending your message. Please try again.',
        type: 'error',
      })
    } finally {
      setLoading(false)
    }
  }

  return { formData, result, loading, handleChange, handleSubmit }
}
