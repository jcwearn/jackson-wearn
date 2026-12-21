import React, { useState } from 'react'

type ResultType = 'success' | 'error'

const ContactForm: React.FC = () => {
  const [formData, setFormData] = useState({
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
      const response = await fetch('/form-submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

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

  return (
    <section className="jw-contact mx-auto w-full max-w-xl p-5 text-left">
      <p className="jw-contact-intro jw-muted text-sm">
        Say hello, ask about a project, or tell me what you are building.
      </p>
      <form onSubmit={handleSubmit} className="mt-4 flex flex-col space-y-4">
        <div className="flex flex-col gap-1 text-left">
          <label htmlFor="name" className="font-medium">
            Name
          </label>
          <input
            onChange={handleChange}
            value={formData.name}
            type="text"
            name="name"
            id="name"
            autoComplete="name"
            required
            className="jw-field"
          />
        </div>
        <div className="flex flex-col gap-1 text-left">
          <label htmlFor="email" className="font-medium">
            Email
          </label>
          <input
            onChange={handleChange}
            value={formData.email}
            type="email"
            name="email"
            id="email"
            autoComplete="email"
            required
            className="jw-field"
          />
        </div>
        <div className="flex flex-col gap-1 text-left">
          <label htmlFor="message" className="font-medium">
            Message
          </label>
          <textarea
            onChange={handleChange}
            value={formData.message}
            name="message"
            id="message"
            rows={5}
            required
            className="jw-field"
          ></textarea>
        </div>
        <button
          type="submit"
          className="jw-button justify-center disabled:opacity-70"
          disabled={loading}
        >
          {loading ? 'Sending…' : 'Send'}
        </button>
        <p
          aria-live="polite"
          className={`min-h-6 text-sm font-medium ${
            result?.type === 'error' ? 'jw-error' : 'jw-success'
          }`}
        >
          {result?.message}
        </p>
      </form>
    </section>
  )
}

export default ContactForm
