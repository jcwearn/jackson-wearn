import React from 'react'
import { IconBase, type IconType } from 'react-icons'
import {
  IoChatbubble,
  IoCompass,
  IoDesktop,
  IoDocumentText,
  IoFolder,
  IoGameController,
  IoMail,
  IoPerson,
  IoStar,
  IoTrash,
} from 'react-icons/io5'

/** Ionicons' own terminal has a prompt too small to see at dock size, so this one is drawn here. */
const Terminal: IconType = (props) => (
  <IconBase attr={{ viewBox: '0 0 512 512' }} {...props}>
    <path
      fillRule="evenodd"
      d="M80 64h352a56 56 0 0 1 56 56v272a56 56 0 0 1-56 56H80a56 56 0 0 1-56-56V120a56 56 0 0 1 56-56zM104 186l30-36 124 104-124 104-30-36 82-68zM272 312h132v46H272z"
    />
  </IconBase>
)

/**
 * All solid shapes from one family, so each app reads from its outline alone at
 * dock size. Contact has two: the desktop's is a mail file, the phone's is the
 * Messages app.
 */
const glyphs: Record<string, IconType> = {
  about: IoPerson,
  work: IoStar,
  projects: IoFolder,
  resume: IoDocumentText,
  contact: IoMail,
  messages: IoChatbubble,
  terminal: Terminal,
  browser: IoCompass,
  games: IoGameController,
  trash: IoTrash,
  desktop: IoDesktop,
}

/** Drawn in the current colour: a `--tint` on the desktop, white on the phone's tinted tiles. */
export const AppIcon: React.FC<{ name: string; size?: number }> = ({ name, size = 24 }) =>
  React.createElement(glyphs[name] ?? glyphs.about, { size, 'aria-hidden': true })
