import { describe, expect, it } from 'vitest'
import {
  DOCK_RESERVE,
  MIN_SIZE,
  SNAP_EDGE,
  createState,
  frontWindow,
  reducer,
  snapZoneAt,
  zoneRect,
} from './windowManager'

// A common laptop viewport below the 32px menu bar.
const bounds = { w: 1280, h: 768 }
const rect = { x: 300, y: 100, w: 500, h: 400 }

const start = () =>
  createState(bounds, [
    { id: 'about', rect },
    { id: 'work', rect: { ...rect, x: 340 } },
  ])

describe('stacking', () => {
  it('puts the last window listed in front', () => {
    expect(frontWindow(start())?.id).toBe('work')
  })

  it('brings a clicked window to the front', () => {
    const state = reducer(start(), { type: 'focus', id: 'about' })
    expect(frontWindow(state)?.id).toBe('about')
  })

  it('hands the front to the next window when the front one is minimized', () => {
    const state = reducer(start(), { type: 'minimize', id: 'work' })
    expect(frontWindow(state)?.id).toBe('about')
  })

  it('restores a minimized window to the front when it is opened again', () => {
    let state = reducer(start(), { type: 'minimize', id: 'work' })
    state = reducer(state, { type: 'open', id: 'work', rect })
    expect(state.windows.find((w) => w.id === 'work')?.minimized).toBe(false)
    expect(frontWindow(state)?.id).toBe('work')
  })

  it('opens each app once: a second open fronts the existing window', () => {
    const state = reducer(start(), { type: 'open', id: 'about', rect })
    expect(state.windows.filter((w) => w.id === 'about')).toHaveLength(1)
    expect(frontWindow(state)?.id).toBe('about')
  })
})

describe('snapping', () => {
  it('splits the screen in halves above the dock', () => {
    const left = zoneRect('left', bounds)
    const right = zoneRect('right', bounds)
    expect(left).toEqual({ x: 0, y: 0, w: 640, h: 768 - DOCK_RESERVE })
    expect(right).toEqual({ x: 640, y: 0, w: 640, h: 768 - DOCK_RESERVE })
  })

  it('picks the zone from where the pointer is released', () => {
    expect(snapZoneAt(2, 300, bounds)).toBe('left')
    expect(snapZoneAt(bounds.w - 2, 300, bounds)).toBe('right')
    expect(snapZoneAt(600, 2, bounds)).toBe('full')
    expect(snapZoneAt(600, 300, bounds)).toBeNull()
    expect(snapZoneAt(SNAP_EDGE + 1, SNAP_EDGE + 1, bounds)).toBeNull()
  })

  it('prefers full screen in a top corner', () => {
    expect(snapZoneAt(2, 2, bounds)).toBe('full')
  })

  // The failure that matters: dragging a snapped window must give back the
  // size it had before, not leave it half-screen.
  it('restores the old size when a snapped window is dragged away', () => {
    let state = reducer(start(), { type: 'snap', id: 'about', zone: 'left' })
    state = reducer(state, { type: 'restoreAt', id: 'about', px: 320, py: 20 })

    const win = state.windows.find((w) => w.id === 'about')!
    expect(win.mode).toBe('normal')
    expect(win.rect.w).toBe(rect.w)
    expect(win.rect.h).toBe(rect.h)
    // The pointer was halfway along the 640-wide half, so it stays halfway
    // along the restored 500-wide window.
    expect(win.rect.x).toBe(320 - rect.w / 2)
  })

  it('toggles maximize and returns to the window it came from', () => {
    let state = reducer(start(), { type: 'toggleMaximize', id: 'about' })
    expect(state.windows.find((w) => w.id === 'about')?.mode).toBe('full')
    state = reducer(state, { type: 'toggleMaximize', id: 'about' })
    const win = state.windows.find((w) => w.id === 'about')!
    expect(win.mode).toBe('normal')
    expect(win.rect).toEqual(rect)
  })

  it('keeps a snapped window snapped when the viewport changes', () => {
    let state = reducer(start(), { type: 'snap', id: 'about', zone: 'right' })
    state = reducer(state, { type: 'setBounds', bounds: { w: 1000, h: 600 } })
    expect(state.windows.find((w) => w.id === 'about')?.mode).toBe('right')
    expect(zoneRect('right', state.bounds).x).toBe(500)
  })
})

describe('moving and resizing', () => {
  it('never lets a window leave the screen entirely', () => {
    const state = reducer(start(), { type: 'move', id: 'about', x: 99999, y: -500 })
    const win = state.windows.find((w) => w.id === 'about')!
    expect(win.rect.x).toBeLessThan(bounds.w)
    expect(win.rect.y).toBe(0)
  })

  it('does not shrink a window below its minimum size', () => {
    const state = reducer(start(), { type: 'resize', id: 'about', w: 10, h: 10 })
    const win = state.windows.find((w) => w.id === 'about')!
    expect([win.rect.w, win.rect.h]).toEqual([MIN_SIZE.w, MIN_SIZE.h])
  })

  it('un-snaps a window that is moved', () => {
    let state = reducer(start(), { type: 'snap', id: 'about', zone: 'left' })
    state = reducer(state, { type: 'move', id: 'about', x: 200, y: 80 })
    expect(state.windows.find((w) => w.id === 'about')?.mode).toBe('normal')
  })
})
