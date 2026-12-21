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
    <section className="w-full max-w-lg mx-auto p-6 text-center overflow-visible relative text-black dark:text-white">
      <h2 className="font-display text-3xl font-bold">Contact Me</h2>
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
            className="p-2 border border-gray-400 rounded w-full bg-white dark:bg-gray-900 text-black dark:text-white"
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
            className="p-2 border border-gray-400 rounded w-full bg-white dark:bg-gray-900 text-black dark:text-white"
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
            className="p-2 border border-gray-400 rounded w-full bg-white dark:bg-gray-900 text-black dark:text-white"
          ></textarea>
        </div>
        <button
          type="submit"
          className="bg-gray-900 hover:bg-gray-700 dark:bg-gray-100 dark:hover:bg-gray-300 disabled:opacity-70 text-white dark:text-gray-900 font-medium p-2 rounded flex items-center justify-center"
          disabled={loading}
        >
          {loading ? 'Sending…' : 'Send'}
        </button>
        <p
          aria-live="polite"
          className={`min-h-6 text-sm font-medium ${
            result?.type === 'error'
              ? 'text-red-700 dark:text-red-300'
              : 'text-green-700 dark:text-green-300'
          }`}
        >
          {result?.message}
        </p>
      </form>
    </section>
  )
}

export default ContactForm
