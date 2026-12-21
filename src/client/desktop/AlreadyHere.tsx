import React, { useEffect, useId, useRef } from 'react'
import { useDesktop } from './desktopContext'

/** A window holding a window holding a window, each about half the size of the last. */
const Doodle: React.FC = () => (
  <svg className="jw-alert-doodle" viewBox="0 0 96 72" aria-hidden="true">
    {[1, 0.6, 0.32].map((scale) => (
      <g
        key={scale}
        transform={`translate(${48 * (1 - scale)} ${46 * (1 - scale)}) scale(${scale})`}
      >
        <rect x="2" y="2" width="92" height="68" rx="8" />
        <path d="M2 17h92" />
        <circle cx="11" cy="9.5" r="2.5" />
        <circle cx="19" cy="9.5" r="2.5" />
      </g>
    ))}
  </svg>
)

/** What a visitor gets for opening this site from inside this site. */
const AlreadyHere: React.FC = () => {
  const { alreadyHere, setAlreadyHere } = useDesktop()
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const textId = useId()

  useEffect(() => {
    if (alreadyHere) ref.current?.showModal()
  }, [alreadyHere])

  if (!alreadyHere) return null

  // State follows the close event, not the button, because Escape closes a
  // modal dialog without going through any handler here.
  return (
    <dialog
      ref={ref}
      role="alertdialog"
      aria-labelledby={titleId}
      aria-describedby={textId}
      className="jw-alert"
      onClose={() => setAlreadyHere(false)}
    >
      <Doodle />
      <h2 id={titleId} className="jw-serif text-xl font-bold">
        Nice try
      </h2>
      <p id={textId} className="jw-muted mt-2 text-sm">
        You are already on jacksonwearn.com. Open it in here and you’d find another Browser window,
        and we both know what you’d click next.
      </p>
      <button type="button" className="jw-button mt-5" onClick={() => ref.current?.close()}>
        Fair enough
      </button>
    </dialog>
  )
}

export default AlreadyHere
