import React from 'react'
import { AppIcon } from './AppIcon'
import { siteShortcuts } from './apps'
import { useDesktop } from './desktopContext'
import type { AppId } from './windowManager'

type Entry =
  | { kind: 'app'; id: AppId; label: string; glyph: string }
  | { kind: 'site'; id: string; label: string; url: string }

const entries: Entry[] = [
  { kind: 'app', id: 'about', label: 'About me.txt', glyph: 'about' },
  { kind: 'app', id: 'work', label: 'Selected work', glyph: 'work' },
  { kind: 'app', id: 'projects', label: 'Projects', glyph: 'projects' },
  { kind: 'app', id: 'resume', label: 'Resume.pdf', glyph: 'resume' },
  { kind: 'app', id: 'contact', label: 'Contact.eml', glyph: 'contact' },
  { kind: 'app', id: 'terminal', label: 'Terminal', glyph: 'terminal' },
  ...siteShortcuts
    .filter((s) => s.id !== 'wedding')
    .map((s): Entry => ({ kind: 'site', id: s.id, label: s.label, url: s.url })),
  { kind: 'app', id: 'browser', label: 'Browser', glyph: 'browser' },
]

const IconButton: React.FC<{ entry: Entry; className?: string }> = ({ entry, className }) => {
  const d = useDesktop()
  const glyph = entry.kind === 'app' ? entry.glyph : entry.id
  return (
    <button
      type="button"
      className={`jw-icon jw-icon-${glyph} ${className ?? ''}`}
      onClick={() => (entry.kind === 'app' ? d.open(entry.id) : d.openSite(entry.url))}
    >
      <span className="jw-icon-tile">
        <AppIcon name={glyph} />
      </span>
      <span className="jw-icon-label">{entry.label}</span>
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
      <IconButton entry={{ kind: 'app', id: 'trash', label: 'Trash', glyph: 'trash' }} />
    </div>
  </>
)
