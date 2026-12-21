import React, { useCallback, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import type { Project } from '../content/projects'

/**
 * Leaves full screen before doing what comes next: until the browser is out, it
 * refuses to focus anything outside the game, so Show game and Play would not take it.
 */
const leaveWholeScreen = (then?: () => void) => {
  if (document.fullscreenElement) void document.exitFullscreen().then(then, then)
  else then?.()
}

/**
 * A running game: it covers the page, menu bar and dock included, under one bar.
 * Closing the dialog only hides it, so the game is still there when the visitor
 * comes back. Unmounting it ends the game.
 */
const GameScreen: React.FC<{
  game: Project
  shown: boolean
  onBack: () => void
  onStop: () => void
}> = ({ game, shown, onBack, onStop }) => {
  const dialog = useRef<HTMLDialogElement>(null)
  const frame = useRef<HTMLIFrameElement>(null)
  const view = useRef<HTMLDivElement>(null)
  const wasHidden = useRef(false)

  // For a game to quiet itself by: not every browser silences a hidden frame
  // (see `allow` below), or tells it that it is off screen. Only the game's own
  // origin gets it, not a site the frame has moved on to.
  const tellHidden = useCallback(
    () =>
      frame.current?.contentWindow?.postMessage(
        { type: 'jw:visibility', hidden: !dialog.current?.open },
        new URL(game.url!).origin,
      ),
    [game.url],
  )

  // What goes full screen is inside the dialog: a dialog is not allowed to, and
  // WebKit draws a full-screen page over an open dialog, hiding the game.
  const toggleWholeScreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void view.current?.requestFullscreen?.().catch(() => {})
  }

  useEffect(() => {
    const el = dialog.current
    if (!el) return
    if (!shown) {
      el.close()
      wasHidden.current = true
      tellHidden()
      return
    }
    if (!el.open) el.showModal()
    // Not on the first showing: there is no game to hear it until the frame loads.
    if (wasHidden.current) tellHidden()
    // Keys go to the game, not to the first button of the bar. Asked again a
    // frame later because Firefox ignores the first ask when the dialog is shown again.
    frame.current?.focus()
    const again = requestAnimationFrame(() => frame.current?.focus())
    return () => cancelAnimationFrame(again)
  }, [shown, tellHidden])

  return createPortal(
    <dialog
      ref={dialog}
      className="jw-play-screen"
      aria-label={game.name}
      onClose={() => leaveWholeScreen(onBack)}
    >
      <div ref={view} className="jw-play-view">
        <div
          className="jw-play-bar"
          onDoubleClick={(e) => {
            // A double press on a button is that button's own business.
            if (!(e.target as HTMLElement).closest('button')) toggleWholeScreen()
          }}
        >
          <div className="jw-lights">
            <button
              type="button"
              className="jw-light jw-light-close"
              aria-label={`Stop ${game.name}`}
              data-tip="Stop"
              onClick={() => leaveWholeScreen(onStop)}
            />
            <button
              type="button"
              className="jw-light jw-light-min"
              aria-label="Back to Games"
              data-tip="Back to Games"
              onClick={() => leaveWholeScreen(onBack)}
            />
            <button
              type="button"
              className="jw-light jw-light-max"
              aria-label="Whole screen"
              data-tip="Whole screen"
              onClick={toggleWholeScreen}
            />
          </div>
          <h2 className="jw-title">{game.name}</h2>
        </div>
        <iframe
          ref={frame}
          title={game.name}
          src={game.url}
          className="jw-frame"
          // A game that moves to another of its own pages drops the focus, and
          // the new page has not heard whether it is hidden.
          onLoad={() => {
            if (dialog.current?.open) frame.current?.focus()
            tellHidden()
          }}
          referrerPolicy="no-referrer"
          // Stops a hidden game's sound without ending it, in Chromium. It only
          // counts if it is on the frame when the game loads.
          allow="media-playback-while-not-visible 'none'"
          // As in BrowserWindow: the games keep their own storage, and every one
          // of them is another origin.
          // oxlint-disable-next-line react/iframe-missing-sandbox
          sandbox="allow-scripts allow-same-origin allow-forms allow-pointer-lock allow-popups allow-popups-to-escape-sandbox"
        />
      </div>
    </dialog>,
    document.body,
  )
}

export default GameScreen
