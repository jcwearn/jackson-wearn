import React from 'react'
import { IoArrowUp } from 'react-icons/io5'
import { useContactForm } from '../../components/useContactForm'

/** The contact form as a text thread: an invitation, then a compose box at the bottom. */
const MessagesScreen: React.FC = () => {
  const { formData, result, loading, sent, handleChange, handleSubmit } = useContactForm()

  return (
    <div className="ios-messages">
      <div className="ios-thread">
        <div className="ios-contact">
          <img src="/profile.jpg" alt="" />
          Jackson
        </div>
        <p className="ios-bubble">
          Say hello, ask about a project, or tell me what you are building.
        </p>
        {sent && <p className="ios-bubble ios-bubble-mine">{sent}</p>}
        <p
          aria-live="polite"
          className={`ios-receipt ${result?.type === 'error' ? 'jw-error' : ''}`}
        >
          {result?.message}
        </p>
      </div>
      <form className="ios-compose" onSubmit={handleSubmit}>
        <div className="ios-group">
          <label className="ios-field">
            <span>Name</span>
            <input
              name="name"
              value={formData.name}
              onChange={handleChange}
              autoComplete="name"
              required
            />
          </label>
          <label className="ios-field">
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
        <div className="ios-compose-row">
          <textarea
            name="message"
            aria-label="Message"
            placeholder="Message"
            rows={2}
            value={formData.message}
            onChange={handleChange}
            required
          />
          <button type="submit" className="ios-send" aria-label="Send" disabled={loading}>
            <IoArrowUp aria-hidden="true" />
          </button>
        </div>
      </form>
    </div>
  )
}

export default MessagesScreen
