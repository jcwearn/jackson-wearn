import { useEffect, useState } from 'react'

/** Atlanta, where I live. Fixed, so a visitor is never asked for their own location. */
export const WEATHER_URL =
  'https://api.open-meteo.com/v1/forecast?latitude=33.749&longitude=-84.388' +
  '&current=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min' +
  '&temperature_unit=fahrenheit&timezone=America%2FNew_York&forecast_days=1'

export type Sky =
  'clear' | 'partly' | 'cloudy' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'showers' | 'storm'

export type Weather = {
  temp: number
  high: number
  low: number
  sky: Sky
  day: boolean
  summary: string
}

/** WMO weather codes, each row covering the codes up to its first number. */
const CODES: [number, Sky, string][] = [
  [0, 'clear', 'Clear'],
  [1, 'clear', 'Mostly clear'],
  [2, 'partly', 'Partly cloudy'],
  [3, 'cloudy', 'Cloudy'],
  [48, 'fog', 'Fog'],
  [57, 'drizzle', 'Drizzle'],
  [67, 'rain', 'Rain'],
  [77, 'snow', 'Snow'],
  [82, 'showers', 'Showers'],
  [86, 'snow', 'Snow showers'],
  [99, 'storm', 'Thunderstorms'],
]

type Reading = {
  current: { temperature_2m: number; weather_code: number; is_day: number }
  daily: { temperature_2m_max: number[]; temperature_2m_min: number[] }
}

export function toWeather({ current, daily }: Reading): Weather {
  const [, sky, summary] = CODES.find(([upTo]) => current.weather_code <= upTo) ?? CODES[3]
  return {
    temp: Math.round(current.temperature_2m),
    high: Math.round(daily.temperature_2m_max[0]),
    low: Math.round(daily.temperature_2m_min[0]),
    sky,
    day: current.is_day === 1,
    summary,
  }
}

/** null while loading; 'unavailable' when the forecast cannot be had. */
export function useWeather(): Weather | 'unavailable' | null {
  const [weather, setWeather] = useState<Weather | 'unavailable' | null>(null)

  useEffect(() => {
    const abort = new AbortController()
    fetch(WEATHER_URL, { signal: abort.signal, referrerPolicy: 'no-referrer' })
      .then((response) => {
        if (!response.ok) throw new Error(`forecast ${response.status}`)
        return response.json() as Promise<Reading>
      })
      .then((reading) => setWeather(toWeather(reading)))
      .catch(() => {
        if (!abort.signal.aborted) setWeather('unavailable')
      })
    return () => abort.abort()
  }, [])

  return weather
}
