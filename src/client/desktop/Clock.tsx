import React, { useEffect, useState } from 'react'

const formatClock = (now: Date, compact: boolean) =>
  now.toLocaleString(
    'en-US',
    compact
      ? { hour: 'numeric', minute: '2-digit' }
      : { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' },
  )

/** The time, short where space is tight. */
const Clock: React.FC<{ compact?: boolean }> = ({ compact }) => {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 15_000)
    return () => clearInterval(timer)
  }, [])

  return (
    <time dateTime={now.toISOString()} className="jw-clock">
      {compact ? (
        formatClock(now, true)
      ) : (
        <>
          <span className="hidden sm:inline">{formatClock(now, false)}</span>
          <span className="sm:hidden">{formatClock(now, true)}</span>
        </>
      )}
    </time>
  )
}

export default Clock
