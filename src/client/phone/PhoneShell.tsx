import React, { useCallback, useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { IoBatteryHalf, IoCellular, IoWifi } from 'react-icons/io5'
import ThemeToggle from '../components/ThemeToggle'
import { apps, appForPath } from '../desktop/apps'
import { Context, useDesktop } from '../desktop/desktopContext'
import Clock from '../desktop/Clock'
import type { AppId } from '../desktop/windowManager'
import HomeScreen from './HomeScreen'
import { phoneLabel } from './homeApps'
import { useWeather } from './weather'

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
  // Held here, so coming back to the home screen does not ask again.
  const weather = useWeather()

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
      <div className="jw-desktop jw-phone" data-phone data-home={current ? undefined : true}>
        <h1 className="sr-only">Jackson Wearn</h1>
        <div className="jw-phone-status">
          <Clock compact />
          <span className="jw-phone-indicators">
            <IoCellular aria-hidden="true" />
            <IoWifi aria-hidden="true" />
            <IoBatteryHalf aria-hidden="true" />
            <ThemeToggle darkMode={desktop.dark} onToggle={desktop.toggleTheme} />
          </span>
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
                {phoneLabel(current) ?? apps[current].title}
              </h2>
            </header>
            <div className="jw-body">{contents[current]}</div>
            <button type="button" className="jw-phone-home" aria-label="Home" onClick={home} />
          </section>
        ) : (
          <HomeScreen open={api.open} openSite={api.openSite} weather={weather} />
        )}
      </div>
    </Context.Provider>
  )
}

export default PhoneShell
