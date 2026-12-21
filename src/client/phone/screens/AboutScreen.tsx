import React from 'react'
import { FaGithub, FaLinkedinIn } from 'react-icons/fa'
import { IoChatbubble, IoChevronForward, IoDocumentText } from 'react-icons/io5'
import { headline, intro, offTheClock } from '../../content/about'
import { useDesktop } from '../../desktop/desktopContext'
import Screen from './Screen'

/** A contact card: the portrait, round action buttons, then grouped details. */
const AboutScreen: React.FC = () => {
  const d = useDesktop()

  return (
    <Screen>
      <div className="ios-profile">
        <img src="/profile.jpg" alt="Jackson" />
        <p className="ios-profile-name">Jackson Wearn</p>
        <p className="ios-secondary">{headline}</p>
      </div>
      <div className="ios-actions">
        <button type="button" onClick={() => d.open('contact')}>
          <IoChatbubble aria-hidden="true" />
          Message
        </button>
        <button type="button" onClick={() => d.open('resume')}>
          <IoDocumentText aria-hidden="true" />
          Resume
        </button>
        <a href="https://github.com/jcwearn" target="_blank" rel="noopener noreferrer">
          <FaGithub aria-hidden="true" />
          GitHub
        </a>
        <a
          href="https://www.linkedin.com/in/jackson-wearn/"
          target="_blank"
          rel="noopener noreferrer"
        >
          <FaLinkedinIn aria-hidden="true" />
          LinkedIn
        </a>
      </div>
      <div className="ios-group ios-prose">
        <p>{intro}</p>
        <p>{offTheClock}</p>
      </div>
      <div className="ios-group">
        <button type="button" className="ios-row" onClick={() => d.open('projects')}>
          <span className="ios-row-main">See all projects</span>
          <IoChevronForward className="ios-chevron" aria-hidden="true" />
        </button>
      </div>
    </Screen>
  )
}

export default AboutScreen
