import React, { useCallback, useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { FaGithub, FaLinkedin } from 'react-icons/fa'
import ThemeToggle from '../components/ThemeToggle'
import { AppIcon } from '../desktop/AppIcon'
import { apps, appForPath } from '../desktop/apps'
import { Context, useDesktop } from '../desktop/desktopContext'
import Clock from '../desktop/Clock'
import Wallpaper from '../desktop/Wallpaper'
import type { AppId } from '../desktop/windowManager'

// No Terminal: typing commands on a touch keyboard is not worth offering.
const homeApps: { id: AppId; label: string; glyph: string }[] = [
  { id: 'about', label: 'About', glyph: 'about' },
  { id: 'work', label: 'Selected work', glyph: 'work' },
  { id: 'projects', label: 'Projects', glyph: 'projects' },
  { id: 'games', label: 'Games', glyph: 'games' },
  { id: 'resume', label: 'Resume', glyph: 'resume' },
  { id: 'contact', label: 'Contact', glyph: 'contact' },
  { id: 'browser', label: 'Browser', glyph: 'browser' },
]

type PhoneState = { app?: AppId; pushed?: boolean } | null

/**
 * The phone version of the site: a home screen of apps, one open at a time and
 * filling the screen. Each app opened is a history entry, so the browser's own
 * back gesture closes it as the on-screen buttons do.
 */
const PhoneShell: React.FC<{ contents: Record<AppId, React.ReactNode> }> = ({ contents }) => {
  const desktop = useDesktop()
  const location = useLocation()
  const navigate = useNavigate()
  const state = location.state as PhoneState

  // A deep link such as /resume has no state, and still opens its app.
  const current: AppId | null =
    state?.app ?? (location.pathname === '/' ? null : appForPath(location.pathname))

  const api = useMemo(() => {
    const open = (id: AppId) => {
      if (id === current) return
      navigate(apps[id].route ?? location.pathname, {
        state: { app: id, pushed: true },
        replace: false,
      })
    }
    return {
      ...desktop,
      open,
      openSite: (url: string) => {
        desktop.setBrowserUrl(url)
        open('browser')
      },
    }
  }, [desktop, current, location.pathname, navigate])

  const back = () => {
    if (state?.pushed) navigate(-1)
    else navigate('/', { replace: true, state: null })
  }
  // Home leaves the history alone behind it, so back returns to the app.
  const home = () => navigate('/', { state: null, replace: false })

  // The section is keyed by app, so this runs once as each one opens.
  const focusOnOpen = useCallback((el: HTMLElement | null) => el?.focus(), [])

  return (
    <Context.Provider value={api}>
      <div className="jw-desktop jw-phone" data-phone>
        <h1 className="sr-only">Jackson Wearn</h1>
        <div className="jw-phone-status">
          <Clock compact />
          <ThemeToggle darkMode={desktop.dark} onToggle={desktop.toggleTheme} />
        </div>

        {current ? (
          <section
            key={current}
            ref={focusOnOpen}
            tabIndex={-1}
            aria-labelledby="jw-phone-title"
            className="jw-phone-app"
          >
            <header className="jw-phone-bar">
              <button type="button" className="jw-phone-back" onClick={back}>
                <span aria-hidden="true">‹</span> Back
              </button>
              <h2 id="jw-phone-title" className="jw-title">
                {apps[current].title}
              </h2>
            </header>
            <div className="jw-body">{contents[current]}</div>
            <button type="button" className="jw-phone-home" aria-label="Home" onClick={home} />
          </section>
        ) : (
          <main className="jw-phone-screen">
            <Wallpaper />
            <nav aria-label="Apps" className="jw-phone-grid">
              {homeApps.map(({ id, label, glyph }) => (
                <button
                  key={id}
                  type="button"
                  className={`jw-icon jw-icon-${glyph}`}
                  onClick={() => api.open(id)}
                >
                  <span className="jw-icon-tile">
                    <AppIcon name={glyph} />
                  </span>
                  <span className="jw-icon-label">{label}</span>
                </button>
              ))}
            </nav>
            <footer className="jw-phone-dock">
              <a
                className="jw-dock-item"
                href="https://github.com/jcwearn"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub"
              >
                <FaGithub size={28} aria-hidden="true" />
              </a>
              <a
                className="jw-dock-item"
                href="https://www.linkedin.com/in/jackson-wearn/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
              >
                <FaLinkedin size={28} aria-hidden="true" />
              </a>
            </footer>
          </main>
        )}
      </div>
    </Context.Provider>
  )
}

export default PhoneShell
