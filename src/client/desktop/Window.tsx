import React, { useEffect, useId, useRef } from 'react'
import { apps } from './apps'
import { useDesktop } from './desktopContext'
import { type AppId, MIN_SIZE, effectiveRect, restoredRect, snapZoneAt } from './windowManager'

const KEY_STEP = 24

type Drag = { px: number; py: number; x: number; y: number; moved: boolean }
type ResizeDrag = { px: number; py: number; w: number; h: number }

/**
 * One window: title bar, three controls, a body and a corner to resize from.
 * Positions are applied as inline style because they change on every pointer
 * move; everything else is stylesheet.
 */
const Window: React.FC<{ id: AppId; children: React.ReactNode }> = ({ id, children }) => {
  const d = useDesktop()
  const win = d.state.windows.find((w) => w.id === id)!
  const app = apps[id]
  const titleId = useId()
  const hintId = useId()
  const ref = useRef<HTMLElement>(null)
  const drag = useRef<Drag | null>(null)
  const resizing = useRef<ResizeDrag | null>(null)

  const front = d.frontId === id
  const rect = effectiveRect(win, d.state.bounds)

  // A window that was just opened or restored takes focus, unless something
  // inside it (the terminal's prompt) already did.
  const openCount = d.state.openCount
  const previous = useRef({ front: false, openCount })
  useEffect(() => {
    const was = previous.current
    previous.current = { front, openCount }
    if (!front || ref.current?.contains(document.activeElement)) return
    if (!was.front || was.openCount !== openCount) ref.current?.focus({ preventScroll: true })
  }, [front, openCount])

  // Pointer positions in the workspace's own coordinates, which is what rects use.
  const local = (e: { clientX: number; clientY: number }) => {
    const origin = ref.current?.offsetParent?.getBoundingClientRect()
    return { px: e.clientX - (origin?.left ?? 0), py: e.clientY - (origin?.top ?? 0) }
  }

  const onTitleDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest('button')) return
    d.focus(id)
    if (d.phone) return
    const { px, py } = local(e)
    drag.current = { px, py, x: rect.x, y: rect.y, moved: false }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }

  const onTitleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = drag.current
    if (!s) return
    const { px, py } = local(e)
    if (!s.moved && Math.hypot(px - s.px, py - s.py) < 4) return
    if (!s.moved && win.mode !== 'normal') {
      const restored = restoredRect(win, px, py, d.state.bounds)
      d.restoreAt(id, px, py)
      Object.assign(s, { x: restored.x, y: restored.y, px, py })
    }
    s.moved = true
    d.move(id, s.x + (px - s.px), s.y + (py - s.py))
    d.setGhost(snapZoneAt(px, py, d.state.bounds))
  }

  const onTitleUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = drag.current
    drag.current = null
    if (!s?.moved) return
    const { px, py } = local(e)
    const zone = snapZoneAt(px, py, d.state.bounds)
    d.setGhost(null)
    if (zone) d.snap(id, zone)
  }

  const onTitleKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget || d.phone) return
    const dx = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    const dy = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
    if (!dx && !dy) return
    e.preventDefault()
    if (e.altKey) {
      if (dy < 0) d.snap(id, 'full')
      else if (dx < 0) d.snap(id, 'left')
      else if (dx > 0) d.snap(id, 'right')
      else d.move(id, win.rect.x, win.rect.y)
    } else if (e.shiftKey) {
      d.resize(id, rect.w + dx * KEY_STEP, rect.h + dy * KEY_STEP)
    } else {
      d.move(id, rect.x + dx * KEY_STEP, rect.y + dy * KEY_STEP)
    }
  }

  const onResizeDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    e.stopPropagation()
    d.focus(id)
    resizing.current = { px: e.clientX, py: e.clientY, w: rect.w, h: rect.h }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  const onResizeMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = resizing.current
    if (!s) return
    d.resize(
      id,
      Math.max(s.w + e.clientX - s.px, MIN_SIZE.w),
      Math.max(s.h + e.clientY - s.py, MIN_SIZE.h),
    )
  }

  const maximized = win.mode === 'full'
  const style: React.CSSProperties = d.phone
    ? { zIndex: win.z }
    : { left: rect.x, top: rect.y, width: rect.w, height: rect.h, zIndex: win.z }

  return (
    <section
      ref={ref}
      tabIndex={-1}
      aria-labelledby={titleId}
      data-window={id}
      data-mode={win.mode}
      data-front={front || undefined}
      hidden={win.minimized || (d.phone && !front)}
      className="jw-window"
      style={style}
      onPointerDown={() => !front && d.focus(id)}
    >
      <div
        className="jw-titlebar"
        tabIndex={0}
        role="group"
        aria-label={`${app.title} window controls`}
        aria-describedby={hintId}
        onPointerDown={onTitleDown}
        onPointerMove={onTitleMove}
        onPointerUp={onTitleUp}
        onPointerCancel={() => {
          drag.current = null
          d.setGhost(null)
        }}
        onDoubleClick={(e) => {
          if (!(e.target as HTMLElement).closest('button') && !d.phone) d.toggleMaximize(id)
        }}
        onKeyDown={onTitleKey}
      >
        <span id={hintId} className="sr-only">
          Arrow keys move the window. Shift with arrows resizes it. Alt with left, right or up snaps
          it to the left half, right half or full screen.
        </span>
        <div className="jw-lights">
          <button
            type="button"
            className="jw-light jw-light-close"
            aria-label={`Close ${app.title}`}
            onClick={() => d.close(id)}
          />
          <button
            type="button"
            className="jw-light jw-light-min"
            aria-label={`Minimize ${app.title}`}
            onClick={() => d.minimize(id)}
          />
          <button
            type="button"
            className="jw-light jw-light-max"
            aria-label={`${maximized ? 'Restore' : 'Maximize'} ${app.title}`}
            onClick={() => d.toggleMaximize(id)}
          />
        </div>
        <h2 id={titleId} className="jw-title">
          {app.title}
        </h2>
      </div>
      <div className="jw-body">{children}</div>
      {!d.phone && (
        <div
          className="jw-resize"
          aria-hidden="true"
          onPointerDown={onResizeDown}
          onPointerMove={onResizeMove}
          onPointerUp={() => (resizing.current = null)}
        />
      )}
    </section>
  )
}

export default Window
