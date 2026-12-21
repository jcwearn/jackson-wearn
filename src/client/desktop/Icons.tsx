import React from 'react'
import { AppIcon } from './AppIcon'
import { useDesktop } from './desktopContext'
import { type AppId, type Rect, effectiveRect } from './windowManager'

type Entry = { id: AppId; label: string; glyph: string }

const entries: Entry[] = [
  { id: 'about', label: 'About me.txt', glyph: 'about' },
  { id: 'work', label: 'Selected work', glyph: 'work' },
  { id: 'projects', label: 'Projects', glyph: 'projects' },
  { id: 'games', label: 'Games', glyph: 'games' },
  { id: 'resume', label: 'Resume.pdf', glyph: 'resume' },
  { id: 'contact', label: 'Contact.eml', glyph: 'contact' },
  { id: 'terminal', label: 'Terminal', glyph: 'terminal' },
  { id: 'browser', label: 'Browser', glyph: 'browser' },
]

/** Where the stylesheet's grid puts the nth icon in the workspace. */
const cell = (n: number): Rect => ({
  x: 14 + 92 * (n % 2),
  y: 20 + 98 * Math.floor(n / 2),
  w: 88,
  h: 94,
})

const covers = (a: Rect, b: Rect) =>
  a.x <= b.x && a.y <= b.y && a.x + a.w >= b.x + b.w && a.y + a.h >= b.y + b.h

const IconButton: React.FC<{
  entry: Entry
  className?: string
  labelOnHover?: boolean
  place?: Rect
}> = ({ entry, className, labelOnHover, place }) => {
  const d = useDesktop()
  // Keyboard focus on an icon that is wholly under a window would be out of sight.
  const covered =
    place &&
    !d.peek &&
    d.state.windows.some((w) => !w.minimized && covers(effectiveRect(w, d.state), place))
  return (
    <button
      type="button"
      tabIndex={covered ? -1 : undefined}
      className={`jw-icon jw-icon-${entry.glyph} ${className ?? ''}`}
      onClick={() => d.launch(entry.id)}
      {...(labelOnHover ? { 'aria-label': entry.label, 'data-tip': entry.label } : {})}
    >
      <span className="jw-icon-tile">
        <AppIcon name={entry.glyph} />
      </span>
      {!labelOnHover && <span className="jw-icon-label">{entry.label}</span>}
    </button>
  )
}

/** The desktop icons, and the trash in the corner. On a phone the same buttons are the home screen. */
export const DesktopIcons: React.FC = () => (
  <>
    <div className="jw-icons">
      {entries.map((e, n) => (
        <IconButton key={e.id} entry={e} place={cell(n)} />
      ))}
    </div>
    <div className="jw-trash">
      <IconButton entry={{ id: 'trash', label: 'Trash', glyph: 'trash' }} labelOnHover />
    </div>
  </>
)
