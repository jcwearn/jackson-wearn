import React from 'react'
import { AppIcon } from './AppIcon'
import { useDesktop } from './desktopContext'
import type { AppId } from './windowManager'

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

const IconButton: React.FC<{ entry: Entry; className?: string; labelOnHover?: boolean }> = ({
  entry,
  className,
  labelOnHover,
}) => {
  const d = useDesktop()
  return (
    <button
      type="button"
      className={`jw-icon jw-icon-${entry.glyph} ${className ?? ''}`}
      onClick={() => d.open(entry.id)}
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
      {entries.map((e) => (
        <IconButton key={e.id} entry={e} />
      ))}
    </div>
    <div className="jw-trash">
      <IconButton entry={{ id: 'trash', label: 'Trash', glyph: 'trash' }} labelOnHover />
    </div>
  </>
)
