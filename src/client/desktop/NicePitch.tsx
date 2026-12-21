import React, { useEffect, useId, useRef } from 'react'
import { useDesktop } from './desktopContext'

/** A magnifying glass with an unimpressed face. */
const Doodle: React.FC = () => (
  <svg className="jw-alert-doodle" viewBox="0 0 96 72" aria-hidden="true">
    <path d="M59 47 79 67" strokeWidth="7" strokeLinecap="round" />
    {/* By style, which outranks the rule that fills a doodle's circles solid. */}
    <circle
      cx="42"
      cy="30"
      r="26"
      style={{ fill: 'var(--jw-win-2)', stroke: 'var(--jw-accent)' }}
    />
    <circle cx="33" cy="26" r="3" />
    <circle cx="51" cy="26" r="3" />
    <path d="M32 40h20" strokeLinecap="round" />
  </svg>
)

/** What a sales pitch gets instead of being sent. */
const NicePitch: React.FC = () => {
  const { pitch, setPitch } = useDesktop()
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const textId = useId()

  useEffect(() => {
    if (pitch) ref.current?.showModal()
  }, [pitch])

  if (!pitch) return null

  const close = () => ref.current?.close()
  const { send } = pitch

  return (
    <dialog
      ref={ref}
      role="alertdialog"
      aria-labelledby={titleId}
      aria-describedby={textId}
      className="jw-alert"
      onClose={() => setPitch(null)}
    >
      <Doodle />
      <h2 id={titleId} className="jw-serif text-xl font-bold">
        {pitch.verdict === 'unsure' ? 'Is this a pitch?' : 'Nice pitch'}
      </h2>
      <p id={textId} className="jw-muted mt-2 text-sm">
        {pitch.verdict === 'unsure'
          ? 'It reads like one, and I am not interested in your SEO optimization services. If I got that wrong, send it.'
          : 'I am not interested in your SEO optimization services. You found this site without them, so it must be doing something right.'}
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-2.5">
        {send ? (
          <>
            <button
              type="button"
              className="jw-button"
              onClick={() => {
                // Closed first: closing hands focus back, and sending then moves it on.
                close()
                send()
              }}
            >
              Not a pitch, send it
            </button>
            <button type="button" className="jw-button jw-button-quiet" onClick={close}>
              You got me
            </button>
          </>
        ) : (
          <button type="button" className="jw-button" onClick={close}>
            Fair enough
          </button>
        )}
      </div>
      {!send && (
        <p className="jw-muted mt-3.5 text-xs">
          Not selling SEO? Reword it, or{' '}
          <a
            href="https://www.linkedin.com/in/jackson-wearn/"
            target="_blank"
            rel="noreferrer"
            className="text-(--jw-link) underline underline-offset-3"
          >
            find me on LinkedIn
          </a>
          .
        </p>
      )}
    </dialog>
  )
}

export default NicePitch
