import React, { useCallback, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { IoBatteryHalf, IoCellular, IoWifi } from 'react-icons/io5'
import ThemeToggle from '../components/ThemeToggle'
import { apps, appForPath, isThisSite } from '../desktop/apps'
import { Context, useDesktop } from '../desktop/desktopContext'
import Clock from '../desktop/Clock'
import Wallpaper from '../desktop/Wallpaper'
import type { AppId } from '../desktop/windowManager'
import { type Category, categories, projects } from '../content/projects'
import { resume, roleId } from '../content/resume'
import HomeScreen from './HomeScreen'
import { phoneLabel } from './homeApps'
import AboutScreen from './screens/AboutScreen'
import BrowserScreen from './screens/BrowserScreen'
import GamesScreen from './screens/GamesScreen'
import MessagesScreen from './screens/MessagesScreen'
import ProjectScreen from './screens/ProjectScreen'
import ProjectsScreen from './screens/ProjectsScreen'
import ResumeScreen, { RoleScreen } from './screens/ResumeScreen'
import WorkScreen from './screens/WorkScreen'
import { useThread } from './thread'
import { useWeather } from './weather'

/** `item` is a page inside an app: a project's source URL or a resume role. */
type PhoneState = { app?: AppId; item?: string; pushed?: boolean } | null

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
  // Held here too: a message still on its way when the visitor leaves Messages
  // can fail, and must be there to try again when they come back.
  const thread = useThread()
  const [category, setCategory] = useState<Category>(categories[0].id)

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
        if (isThisSite(url)) {
          desktop.setAlreadyHere(true)
          return
        }
        desktop.setBrowserUrl(url)
        open('browser')
      },
    }
  }, [desktop, current, location.pathname, navigate])

  const show = (item: string) =>
    navigate(location.pathname, { state: { app: current, item, pushed: true } })

  const item = state?.item
  const project = item ? projects.find((p) => p.source === item) : undefined
  const role = item ? resume.experience.find((r) => roleId(r) === item) : undefined
  const title =
    project?.name ?? role?.company ?? (current && (phoneLabel(current) ?? apps[current].title))

  const screen = () => {
    if (project) return <ProjectScreen project={project} />
    if (role) return <RoleScreen role={role} />
    switch (current) {
      case 'about':
        return <AboutScreen />
      case 'work':
        return <WorkScreen show={show} />
      case 'projects':
        return <ProjectsScreen category={category} pick={setCategory} show={show} />
      case 'games':
        return <GamesScreen show={show} />
      case 'resume':
        return <ResumeScreen show={show} />
      case 'contact':
        return <MessagesScreen thread={thread} />
      case 'browser':
        return <BrowserScreen />
      default:
        return current && contents[current]
    }
  }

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
        <Wallpaper />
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
            key={`${current}:${item ?? ''}`}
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
                {title}
              </h2>
            </header>
            <div className="jw-body">{screen()}</div>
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
