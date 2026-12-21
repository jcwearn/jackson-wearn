import React from 'react'
import { IoArrowUp } from 'react-icons/io5'
import { useContactForm } from '../../components/useContactForm'

/** The contact form as a text thread: an invitation, then a compose box at the bottom. */
const MessagesScreen: React.FC = () => {
  const { formData, result, loading, sent, handleChange, handleSubmit } = useContactForm()

  return (
    <div className="jwm-messages">
      <div className="jwm-thread">
        <div className="jwm-contact">
          <img src="/profile.jpg" alt="" />
          Jackson
        </div>
        <p className="jwm-bubble">
          Say hello, ask about a project, or tell me what you are building.
        </p>
        {sent && <p className="jwm-bubble jwm-bubble-mine">{sent}</p>}
        <p
          aria-live="polite"
          className={`jwm-receipt ${result?.type === 'error' ? 'jw-error' : ''}`}
        >
          {result?.message}
        </p>
      </div>
      <form className="jwm-compose" onSubmit={handleSubmit}>
        <div className="jwm-group">
          <label className="jwm-field">
            <span>Name</span>
            <input
              name="name"
              value={formData.name}
              onChange={handleChange}
              autoComplete="name"
              required
            />
          </label>
          <label className="jwm-field">
            <span>Email</span>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              autoComplete="email"
              required
            />
          </label>
        </div>
        <div className="jwm-compose-row">
          <textarea
            name="message"
            aria-label="Message"
            placeholder="Message"
            rows={2}
            value={formData.message}
            onChange={handleChange}
            required
          />
          <button type="submit" className="jwm-send" aria-label="Send" disabled={loading}>
            <IoArrowUp aria-hidden="true" />
          </button>
        </div>
      </form>
    </div>
  )
}

export default MessagesScreen
