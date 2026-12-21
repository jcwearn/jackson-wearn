import React, { useState } from 'react'

type ResultType = 'success' | 'error'

export function useContactForm() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    message: '',
  })

  const [result, setResult] = useState<{ message: string; type: ResultType } | null>(null)

  const [loading, setLoading] = useState(false)
  /** The last message that got through, for a view that shows it as sent. */
  const [sent, setSent] = useState<string | null>(null)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    setResult(null)

    try {
      const response = await fetch('/form-submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      if (response.ok) {
        setResult({ message: 'Thanks, your message was sent.', type: 'success' })
        setSent(formData.message)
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

  return { formData, result, loading, sent, handleChange, handleSubmit }
}
