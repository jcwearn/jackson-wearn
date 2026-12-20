import React, { useEffect, useState } from 'react'
import { Link } from 'react-router'
import ThemeToggle from '../components/ThemeToggle'
import { apps } from './apps'
import { useDesktop } from './desktopContext'
import type { AppId } from './windowManager'

const pageLinks: AppId[] = ['about', 'projects', 'resume']

const formatClock = (now: Date, compact: boolean) =>
  now.toLocaleString(
    'en-US',
    compact
      ? { hour: 'numeric', minute: '2-digit' }
      : { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' },
  )

const Clock: React.FC = () => {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 15_000)
    return () => clearInterval(timer)
  }, [])

  return (
    <time dateTime={now.toISOString()} className="jw-clock">
      <span className="hidden sm:inline">{formatClock(now, false)}</span>
      <span className="sm:hidden">{formatClock(now, true)}</span>
    </time>
  )
}

/**
 * The top bar. The three page links are real links whose aria-current follows
 * the window in front; Contact and Terminal are buttons because they have no
 * page of their own.
 */
const MenuBar: React.FC = () => {
  const d = useDesktop()
  const currentRoute = d.frontId ? apps[d.frontId].route : undefined

  return (
    <div className="jw-menubar">
      <span className="jw-brand" aria-hidden="true">
        <span className="jw-brand-dot" />
        jwOS
      </span>
      <nav aria-label="Main" className="jw-menu">
        {pageLinks.map((id) => {
          const { route, title } = apps[id]
          return (
            <Link
              key={id}
              to={route!}
              aria-current={currentRoute === route ? 'page' : undefined}
              onClick={(e) => {
                // Opening the window pushes the route itself. Letting the link
                // navigate as well would push it twice and break Back.
                if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
                e.preventDefault()
                d.open(id)
              }}
            >
              {title}
            </Link>
          )
        })}
        {(['contact', 'terminal'] as const).map((id) => (
          <button key={id} type="button" className="jw-menu-button" onClick={() => d.open(id)}>
            {apps[id].title}
          </button>
        ))}
      </nav>
      <div className="jw-status">
        <ThemeToggle darkMode={d.dark} onToggle={d.toggleTheme} />
        <Clock />
      </div>
    </div>
  )
}

export default MenuBar
