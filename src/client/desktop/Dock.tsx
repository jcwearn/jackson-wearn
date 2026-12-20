import React from 'react'
import { FaGithub, FaLinkedin } from 'react-icons/fa'
import { AppIcon } from './AppIcon'
import { apps } from './apps'
import { useDesktop } from './desktopContext'
import type { AppId } from './windowManager'

const items: { id: AppId; glyph: string }[] = [
  { id: 'about', glyph: 'about' },
  { id: 'work', glyph: 'work' },
  { id: 'projects', glyph: 'projects' },
  { id: 'games', glyph: 'games' },
  { id: 'resume', glyph: 'resume' },
  { id: 'contact', glyph: 'contact' },
  { id: 'terminal', glyph: 'terminal' },
  { id: 'browser', glyph: 'browser' },
]

/**
 * The dock. A running app shows a dot; pressing it restores a minimized
 * window, minimizes the one in front, or brings a buried one forward.
 * It is the page's footer, so the social links live here too.
 */
const Dock: React.FC = () => {
  const d = useDesktop()

  const press = (id: AppId) => {
    const win = d.state.windows.find((w) => w.id === id)
    if (win && !win.minimized && d.frontId === id) d.minimize(id)
    else d.open(id)
  }

  return (
    <footer className="jw-dock" aria-label="Dock">
      {items.map(({ id, glyph }) => {
        const win = d.state.windows.find((w) => w.id === id)
        return (
          <button
            key={id}
            type="button"
            className={`jw-dock-item jw-icon-${glyph}`}
            data-dock={id}
            data-tip={apps[id].title}
            aria-label={apps[id].title}
            aria-pressed={win ? !win.minimized : false}
            onClick={() => press(id)}
          >
            <AppIcon name={glyph} />
            <span
              className="jw-dock-dot"
              data-running={win ? '' : undefined}
              data-minimized={win?.minimized ? '' : undefined}
            />
          </button>
        )
      })}
      <span className="jw-dock-sep" aria-hidden="true" />
      <button
        type="button"
        className="jw-dock-item jw-icon-desktop"
        aria-label="Show desktop"
        data-tip="Show desktop"
        aria-pressed={d.peek}
        onClick={d.togglePeek}
      >
        <AppIcon name="desktop" />
      </button>
      <a
        className="jw-dock-item"
        href="https://github.com/jcwearn"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="GitHub"
        data-tip="GitHub"
      >
        <FaGithub size={22} aria-hidden="true" />
      </a>
      <a
        className="jw-dock-item"
        href="https://www.linkedin.com/in/jackson-wearn/"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="LinkedIn"
        data-tip="LinkedIn"
      >
        <FaLinkedin size={22} aria-hidden="true" />
      </a>
    </footer>
  )
}

export default Dock
