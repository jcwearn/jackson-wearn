import React from 'react'
import { AppIcon } from '../desktop/AppIcon'
import type { AppId } from '../desktop/windowManager'
import { dockApps, gridApps, type PhoneApp } from './homeApps'
import type { Weather } from './weather'
import { ClockWidget, WeatherWidget } from './Widgets'

/** The dock's apps have no caption, to keep it compact, so each is named for screen readers. */
const AppTile: React.FC<{ app: PhoneApp; open: (id: AppId) => void; docked?: boolean }> = ({
  app,
  open,
  docked,
}) => {
  const { label } = app
  const content = (
    <>
      <span className={`jw-app-tile jw-app-${app.id ?? label.toLowerCase()}`}>
        {app.id ? <AppIcon name={app.glyph ?? app.id} /> : <app.Icon aria-hidden="true" />}
      </span>
      {!docked && <span className="jw-app-label">{label}</span>}
    </>
  )
  const name = docked ? label : undefined

  return app.id ? (
    <button type="button" className="jw-app" aria-label={name} onClick={() => open(app.id)}>
      {content}
    </button>
  ) : (
    <a
      className="jw-app"
      href={app.href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={name}
    >
      {content}
    </a>
  )
}

const HomeScreen: React.FC<{
  open: (id: AppId) => void
  openSite: (url: string) => void
  weather: Weather | 'unavailable' | null
}> = ({ open, openSite, weather }) => (
  <main className="jw-phone-screen">
    <div className="jw-widgets">
      <WeatherWidget weather={weather} />
      <ClockWidget onOpen={() => openSite('https://clock.jacksonwearn.com')} />
    </div>
    <nav aria-label="Apps" className="jw-phone-grid">
      {gridApps.map((app) => (
        <AppTile key={app.label} app={app} open={open} />
      ))}
    </nav>
    <nav aria-label="Dock" className="jw-phone-dock">
      {dockApps.map((app) => (
        <AppTile key={app.label} app={app} open={open} docked />
      ))}
    </nav>
  </main>
)

export default HomeScreen
