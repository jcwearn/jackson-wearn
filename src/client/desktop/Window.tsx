import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { apps } from './apps'
import { useDesktop } from './desktopContext'
import { type AppId, MIN_SIZE, effectiveRect, restoredRect, snapZoneAt } from './windowManager'

const KEY_STEP = 24
/** How long a minimize, restore, maximize or snap takes. The stylesheet's transitions match. */
const MOVE_MS = 350
/** Minimize and restore take longer, so the pinch toward the dock can be seen. */
const FLIGHT_MS = 600
const reducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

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

  // Maximize, snap and restore glide between rectangles. Dragging and resizing
  // must not: the window has to stay under the pointer. So the glide is switched
  // on by the handlers that ask for a new rectangle and off when a drag starts.
  const [gliding, setGliding] = useState(false)
  const glideTimer = useRef(0)
  const glide = (on: boolean) => {
    window.clearTimeout(glideTimer.current)
    setGliding(on && !d.phone)
    if (on) glideTimer.current = window.setTimeout(() => setGliding(false), MOVE_MS + 60)
  }
  useEffect(() => () => window.clearTimeout(glideTimer.current), [])
  const toggleMax = () => {
    glide(true)
    d.toggleMaximize(id)
  }
  const snapTo = (zone: 'left' | 'right' | 'full') => {
    glide(true)
    d.snap(id, zone)
  }

  // A minimized window stays mounted while it shrinks into its dock icon and is
  // only hidden (out of the tab order and the accessibility tree) once it lands.
  const [settled, setSettled] = useState(win.minimized)
  const [wasMinimized, setWasMinimized] = useState(win.minimized)
  if (wasMinimized !== win.minimized) {
    setWasMinimized(win.minimized)
    if (!win.minimized) setSettled(false)
  }
  // No flight where there is nothing to see it, or nothing to run it.
  const instant = d.phone || reducedMotion() || typeof HTMLElement.prototype.animate !== 'function'
  const lastMinimized = useRef(win.minimized)
  const flight = useRef<Animation | null>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || lastMinimized.current === win.minimized) return
    lastMinimized.current = win.minimized
    flight.current?.cancel()
    if (instant) return
    const box = el.getBoundingClientRect()
    const icon = document.querySelector(`[data-dock="${id}"]`)?.getBoundingClientRect()
    // The genie: the bottom edge pinches toward the icon first, then the whole
    // window is drawn down into it. Transform and clip share an origin at the
    // window's bottom centre, so the bottom edge is what lands on the icon.
    const iconX = icon ? icon.left + icon.width / 2 : box.left + box.width / 2
    const dx = iconX - (box.left + box.width / 2)
    const dy = icon ? icon.top + icon.height / 2 - box.bottom : 80
    const where = box.width > 0 ? Math.min(Math.max((iconX - box.left) / box.width, 0.1), 0.9) : 0.5
    // The polygon reaches a little past the box on the open sides so the
    // window's shadow is not cut off the moment the animation starts.
    const pinch = (half: number) => {
      const right = half >= 1 ? 104 : Math.min((where + half) * 100, 100)
      const left = half >= 1 ? -4 : Math.max((where - half) * 100, 0)
      return `polygon(-4% -4%, 104% -4%, ${right}% ${half >= 1 ? 104 : 100}%, ${left}% ${half >= 1 ? 104 : 100}%)`
    }
    const frame = (
      offset: number,
      move: number,
      sx: number,
      sy: number,
      half: number,
      opacity = 1,
    ) => ({
      offset,
      transformOrigin: '50% 100%',
      transform: `translate(${dx * move}px, ${dy * move}px) scale(${sx}, ${sy})`,
      clipPath: pinch(half),
      opacity,
    })
    const down = [
      frame(0, 0, 1, 1, 1),
      frame(0.3, 0.06, 0.98, 0.97, 0.3),
      frame(0.65, 0.5, 0.55, 0.5, 0.09),
      frame(0.88, 0.92, 0.14, 0.12, 0.03),
      frame(1, 1, 0.1, 0.05, 0.02, 0),
    ]
    const up = down.map((f) => ({ ...f, offset: 1 - f.offset })).reverse()
    const run = el.animate(win.minimized ? down : up, {
      duration: FLIGHT_MS,
      easing: win.minimized
        ? 'cubic-bezier(0.45, 0, 0.75, 0.45)'
        : 'cubic-bezier(0.25, 0.55, 0.5, 1)',
      fill: win.minimized ? 'forwards' : 'none',
    })
    flight.current = run
    if (win.minimized) run.onfinish = () => setSettled(true)
  }, [win.minimized, instant, id])

  // Show desktop: slide off the nearer side, far enough that no edge is left.
  const away =
    rect.x + rect.w / 2 < d.state.bounds.w / 2
      ? -(rect.x + rect.w + 48)
      : d.state.bounds.w - rect.x + 48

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
    if (!s.moved) glide(false)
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
    if (zone) snapTo(zone)
  }

  const onTitleKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget || d.phone) return
    const dx = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    const dy = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
    if (!dx && !dy) return
    e.preventDefault()
    if (e.altKey) {
      if (dy < 0) snapTo('full')
      else if (dx < 0) snapTo('left')
      else if (dx > 0) snapTo('right')
      else {
        glide(true)
        d.move(id, win.rect.x, win.rect.y)
      }
    } else if (e.shiftKey) {
      d.resize(id, rect.w + dx * KEY_STEP, rect.h + dy * KEY_STEP)
    } else {
      d.move(id, rect.x + dx * KEY_STEP, rect.y + dy * KEY_STEP)
    }
  }

  const onResizeDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    e.stopPropagation()
    glide(false)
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
    : {
        left: rect.x,
        top: rect.y,
        width: rect.w,
        height: rect.h,
        zIndex: win.z,
        translate: d.peek ? `${away}px 0` : undefined,
      }

  return (
    <section
      ref={ref}
      tabIndex={-1}
      aria-labelledby={titleId}
      data-window={id}
      data-mode={win.mode}
      data-front={front || undefined}
      data-gliding={gliding || undefined}
      inert={d.peek || undefined}
      hidden={(win.minimized && (settled || instant)) || (d.phone && !front)}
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
          if (!(e.target as HTMLElement).closest('button') && !d.phone) toggleMax()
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
            onClick={toggleMax}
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
