import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { apps } from './apps'
import { playGenie } from './genie'
import { useDesktop } from './desktopContext'
import { type Column, neighbor } from './tiling'
import {
  type AppId,
  type Rect,
  MIN_SIZE,
  dropAt,
  effectiveRect,
  restoredRect,
  snapZoneAt,
  zoneRect,
} from './windowManager'

const KEY_STEP = 24
/** How long a minimize, restore, maximize or snap takes. The stylesheet's transitions match. */
const MOVE_MS = 350
/** Above every other window while it is dragged over them. */
const HELD_Z = 10000
/** Minimize and restore take longer, so the pinch toward the dock can be seen. */
const FLIGHT_MS = 600
const reducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

type Drag = { px: number; py: number; x: number; y: number; w: number; h: number; moved: boolean }
type ResizeDrag = { px: number; py: number; w: number; h: number; from: Column[]; moved: boolean }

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
  const rect = effectiveRect(win, d.state)

  // With Tidy on, a dragged window only follows the pointer until it is let go:
  // the arrangement decides where it lands.
  const [held, setHeld] = useState<Rect | null>(null)

  // Maximize, snap, restore and rearranging glide between rectangles. Dragging
  // and resizing must not: the window has to stay under the pointer. So the glide
  // is switched on by what asks for a new rectangle and off when a drag starts.
  const [glides, setGlides] = useState(0)
  const [gliding, setGliding] = useState(false)
  const glide = (on: boolean) => {
    setGliding(on)
    if (on) setGlides((n) => n + 1)
  }
  // Counted, so a second glide starts its own time rather than ending on the first's.
  useEffect(() => {
    if (glides === 0) return
    const timer = window.setTimeout(() => setGliding(false), MOVE_MS + 60)
    return () => window.clearTimeout(timer)
  }, [glides])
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
  const [shuffles, setShuffles] = useState(d.state.shuffles)
  if (wasMinimized !== win.minimized || shuffles !== d.state.shuffles) {
    setWasMinimized(win.minimized)
    setShuffles(d.state.shuffles)
    // A window on its way to or from the dock is measured where it is drawn, so
    // that one must be in place already.
    if (wasMinimized !== win.minimized) {
      if (!win.minimized) setSettled(false)
      setGliding(false)
    } else {
      glide(true)
    }
  }
  // No flight where there is nothing to see it, or nothing to run it.
  const instant = reducedMotion() || typeof HTMLElement.prototype.animate !== 'function'
  const lastMinimized = useRef(win.minimized)
  const flight = useRef<{ cancel: () => void } | null>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || lastMinimized.current === win.minimized) return
    lastMinimized.current = win.minimized
    flight.current?.cancel()
    if (instant) return
    const box = el.getBoundingClientRect()
    const icon = document.querySelector(`[data-dock="${id}"]`)?.getBoundingClientRect()
    const target = icon
      ? { x: icon.left + icon.width / 2, y: icon.top + icon.height / 2, w: icon.width }
      : { x: box.left + box.width / 2, y: box.bottom + 80, w: 0 }
    const minimizing = win.minimized
    const stop = playGenie(el, box, target, !minimizing, FLIGHT_MS, () => {
      if (minimizing) setSettled(true)
    })
    flight.current = { cancel: stop }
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
    const { px, py } = local(e)
    drag.current = { px, py, x: rect.x, y: rect.y, w: rect.w, h: rect.h, moved: false }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }

  const onTitleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = drag.current
    if (!s) return
    // A release can go missing, and the window must not follow a pointer nobody holds.
    if (e.buttons === 0) return endDrag()
    const { px, py } = local(e)
    if (!s.moved && Math.hypot(px - s.px, py - s.py) < 4) return
    if (!s.moved) glide(false)
    if (!s.moved && win.mode !== 'normal') {
      // Arranged, it comes away at the size of its place; floating, at its own.
      const restored = d.state.tidy
        ? effectiveRect({ ...win, mode: 'normal' }, d.state)
        : restoredRect(win, px, py, d.state)
      const along = rect.w > 0 ? (px - rect.x) / rect.w : 0.5
      const x = d.state.tidy ? px - restored.w * along : restored.x
      const y = d.state.tidy ? Math.max(py - 16, 0) : restored.y
      d.restoreAt(id, px, py)
      Object.assign(s, { x, y, w: restored.w, h: restored.h, px, py })
    }
    s.moved = true
    const to = { x: s.x + (px - s.px), y: s.y + (py - s.py) }
    if (!d.state.tidy) {
      d.move(id, to.x, to.y)
      const zone = snapZoneAt(px, py, d.state.bounds)
      d.setGhost(zone && { rect: zoneRect(zone, d.state.bounds) })
      return
    }
    setHeld({ x: to.x, y: Math.max(to.y, 0), w: s.w, h: s.h })
    const drop = dropAt(d.state, id, px, py)
    d.setGhost(
      drop && {
        rect: drop.rect,
        label:
          drop.kind === 'swap'
            ? `Swap with ${apps[drop.with].title}`
            : drop.kind === 'full'
              ? 'Fill the screen'
              : 'Back to its place',
      },
    )
  }

  const endDrag = () => {
    drag.current = null
    setHeld(null)
    d.setGhost(null)
  }

  const onTitleUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = drag.current
    if (!s?.moved) {
      drag.current = null
      return
    }
    const { px, py } = local(e)
    endDrag()
    if (!d.state.tidy) {
      const zone = snapZoneAt(px, py, d.state.bounds)
      if (zone) snapTo(zone)
      return
    }
    glide(true)
    const drop = dropAt(d.state, id, px, py)
    if (drop?.kind === 'full') snapTo('full')
    else if (drop?.kind === 'swap') d.swap(id, drop.with)
  }

  const onTitleKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return
    const dx = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    const dy = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
    if (!dx && !dy) return
    e.preventDefault()
    if (e.altKey) {
      if (dy < 0) snapTo('full')
      else if (dy > 0) {
        glide(true)
        d.restore(id)
      } else if (!d.state.tidy) snapTo(dx < 0 ? 'left' : 'right')
    } else if (d.state.tidy) {
      // The arrangement is out of sight behind a full-screen window.
      if (win.mode !== 'normal') {
        glide(true)
        d.restore(id)
      } else if (e.shiftKey) d.grow(id, dx * KEY_STEP, dy * KEY_STEP)
      else {
        const other = neighbor(d.state.columns, id, dx, dy)
        if (other) d.swap(id, other)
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
    // Safari would otherwise select the windows' text as the pointer crosses it.
    e.preventDefault()
    glide(false)
    d.focus(id)
    resizing.current = {
      px: e.clientX,
      py: e.clientY,
      w: rect.w,
      h: rect.h,
      from: d.state.columns,
      moved: false,
    }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  const onResizeMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = resizing.current
    if (!s) return
    if (e.buttons === 0) return endResize()
    s.moved = true
    if (d.state.tidy) {
      d.resizeTile(s.from, id, e.clientX - s.px, e.clientY - s.py)
      return
    }
    d.resize(
      id,
      Math.max(s.w + e.clientX - s.px, MIN_SIZE.w),
      Math.max(s.h + e.clientY - s.py, MIN_SIZE.h),
    )
  }

  const endResize = () => {
    if (d.state.tidy && resizing.current?.moved) d.settle()
    resizing.current = null
  }

  const maximized = win.mode === 'full'
  const style: React.CSSProperties = {
    left: (held ?? rect).x,
    top: (held ?? rect).y,
    width: (held ?? rect).w,
    height: (held ?? rect).h,
    zIndex: held ? HELD_Z : win.z,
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
      data-held={held ? true : undefined}
      inert={d.peek || undefined}
      hidden={win.minimized && (settled || instant)}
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
        onPointerCancel={endDrag}
        onDoubleClick={(e) => {
          if (!(e.target as HTMLElement).closest('button')) toggleMax()
        }}
        onKeyDown={onTitleKey}
      >
        <span id={hintId} className="sr-only">
          {d.state.tidy
            ? 'Arrow keys swap the window with the one beside it. Shift with arrows resizes it. Alt with up fills the screen and with down puts it back.'
            : 'Arrow keys move the window. Shift with arrows resizes it. Alt with left, right or up snaps it to the left half, right half or full screen.'}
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
      <div className="jw-body @container">{children}</div>
      <div
        className="jw-resize"
        aria-hidden="true"
        onPointerDown={onResizeDown}
        onPointerMove={onResizeMove}
        onPointerUp={endResize}
        onPointerCancel={endResize}
      />
    </section>
  )
}

export default Window
