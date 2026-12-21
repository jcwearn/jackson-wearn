import type { IconType } from 'react-icons'
import { FaGithub, FaLinkedinIn } from 'react-icons/fa'
import type { AppId } from '../desktop/windowManager'

/**
 * Apps draw the desktop's own icon for their id, unless `glyph` names another;
 * outside links bring a brand mark.
 */
export type PhoneApp = { label: string } & (
  { id: AppId; glyph?: string } | { id?: never; href: string; Icon: IconType }
)

// No Terminal: typing commands on a touch keyboard is not worth offering.
export const gridApps: PhoneApp[] = [
  { id: 'about', label: 'About' },
  { id: 'work', label: 'Selected work' },
  { id: 'projects', label: 'Projects' },
  { id: 'browser', label: 'Browser' },
  { id: 'resume', label: 'Resume' },
]

export const dockApps: PhoneApp[] = [
  { label: 'GitHub', Icon: FaGithub, href: 'https://github.com/jcwearn' },
  { label: 'LinkedIn', Icon: FaLinkedinIn, href: 'https://www.linkedin.com/in/jackson-wearn/' },
  { id: 'contact', label: 'Messages', glyph: 'messages' },
  { id: 'games', label: 'Games' },
]

/** The name an app goes by on the phone, where it differs from its window's title. */
export const phoneLabel = (id: AppId) =>
  [...gridApps, ...dockApps].find((app) => app.id === id)?.label
