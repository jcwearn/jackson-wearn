import type { IconType } from 'react-icons'
import { FaGithub, FaLinkedinIn } from 'react-icons/fa'
import {
  IoChatbubble,
  IoCompass,
  IoDocumentText,
  IoFolder,
  IoGameController,
  IoPerson,
  IoStar,
} from 'react-icons/io5'
import type { AppId } from '../desktop/windowManager'

export type PhoneApp = { label: string; Icon: IconType } & (
  { id: AppId } | { id?: never; href: string }
)

// No Terminal: typing commands on a touch keyboard is not worth offering.
export const gridApps: PhoneApp[] = [
  { id: 'about', label: 'About', Icon: IoPerson },
  { id: 'work', label: 'Selected work', Icon: IoStar },
  { id: 'projects', label: 'Projects', Icon: IoFolder },
  { id: 'games', label: 'Games', Icon: IoGameController },
  { label: 'LinkedIn', Icon: FaLinkedinIn, href: 'https://www.linkedin.com/in/jackson-wearn/' },
]

export const dockApps: PhoneApp[] = [
  { label: 'GitHub', Icon: FaGithub, href: 'https://github.com/jcwearn' },
  { id: 'browser', label: 'Browser', Icon: IoCompass },
  { id: 'contact', label: 'Messages', Icon: IoChatbubble },
  { id: 'resume', label: 'Resume', Icon: IoDocumentText },
]

/** The name an app goes by on the phone, where it differs from its window's title. */
export const phoneLabel = (id: AppId) =>
  [...gridApps, ...dockApps].find((app) => app.id === id)?.label
