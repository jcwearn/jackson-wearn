import React, { useEffect, useState } from 'react'
import type { IconType } from 'react-icons'
import {
  IoCloud,
  IoCloudyNight,
  IoMoon,
  IoPartlySunny,
  IoRainy,
  IoSnow,
  IoSunny,
  IoThunderstorm,
} from 'react-icons/io5'
import type { Sky, Weather } from './weather'

const skyIcons: Record<Sky, [day: IconType, night: IconType]> = {
  clear: [IoSunny, IoMoon],
  partly: [IoPartlySunny, IoCloudyNight],
  cloudy: [IoCloud, IoCloud],
  fog: [IoCloud, IoCloud],
  drizzle: [IoRainy, IoRainy],
  rain: [IoRainy, IoRainy],
  showers: [IoRainy, IoRainy],
  snow: [IoSnow, IoSnow],
  storm: [IoThunderstorm, IoThunderstorm],
}

const SkyIcon: React.FC<{ sky: Sky; day: boolean }> = ({ sky, day }) =>
  React.createElement(skyIcons[sky][day ? 0 : 1], { 'aria-hidden': true, size: 20 })

export const WeatherWidget: React.FC<{ weather: Weather | 'unavailable' | null }> = ({
  weather,
}) => {
  const reading = weather && weather !== 'unavailable' ? weather : null

  return (
    <figure className="jw-widget-slot">
      <a
        className="jw-widget jw-widget-weather"
        href="https://open-meteo.com/"
        target="_blank"
        rel="noopener noreferrer"
      >
        <span className="jw-widget-place">Atlanta</span>
        <span className="jw-widget-temp">{reading ? `${reading.temp}°` : '--°'}</span>
        <SkyIcon sky={reading?.sky ?? 'cloudy'} day={reading?.day ?? true} />
        <span className="jw-widget-line">
          {reading ? reading.summary : weather === 'unavailable' ? 'Unavailable' : 'Loading'}
        </span>
        {reading && (
          <span className="jw-widget-line">
            H:{reading.high}° L:{reading.low}°
          </span>
        )}
        {/* Open-Meteo's licence asks for a link beside its data; the widget is that link. */}
        <span className="sr-only">Forecast from Open-Meteo</span>
      </a>
      <figcaption>Weather</figcaption>
    </figure>
  )
}

const atlanta = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  hour: 'numeric',
  minute: '2-digit',
})

/** A clock face showing the time where I am. Tapping it opens World Clock. */
export const ClockWidget: React.FC<{ onOpen: () => void }> = ({ onOpen }) => {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 15_000)
    return () => clearInterval(timer)
  }, [])

  const parts = atlanta.formatToParts(now)
  const part = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  const minute = part('minute')
  const hourAngle = (part('hour') % 12) * 30 + minute / 2
  const time = atlanta.format(now)

  return (
    <figure className="jw-widget-slot">
      <button
        type="button"
        className="jw-widget jw-widget-clock"
        aria-label={`${time} in Atlanta. Open World Clock`}
        onClick={onOpen}
      >
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="48" className="jw-clock-face" />
          {Array.from({ length: 12 }, (_, i) => (
            <line
              key={i}
              x1="50"
              y1="7"
              x2="50"
              y2="13"
              className="jw-clock-tick"
              transform={`rotate(${i * 30} 50 50)`}
            />
          ))}
          <line
            x1="50"
            y1="50"
            x2="50"
            y2="27"
            className="jw-clock-hour"
            transform={`rotate(${hourAngle} 50 50)`}
          />
          <line
            x1="50"
            y1="50"
            x2="50"
            y2="15"
            className="jw-clock-minute"
            transform={`rotate(${minute * 6} 50 50)`}
          />
          <circle cx="50" cy="50" r="3" className="jw-clock-pin" />
        </svg>
      </button>
      <figcaption>Clock</figcaption>
    </figure>
  )
}
