import { describe, expect, it } from 'vitest'
import { startupRect } from './apps'
import {
  type Action,
  type AppId,
  DOCK_RESERVE,
  MIN_SIZE,
  SNAP_EDGE,
  type Size,
  createState,
  effectiveRect,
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

// The ask: make the browser smaller and the open windows adjust, rather than
// running off its edge. The sizes are the reporter's own: a 1470 by 811 browser
// where About and Selected work both fit, narrowed to 919, where Selected work
// was cut off. Bounds are 32 less in height, for the menu bar.
describe('fitting the browser', () => {
  const wide = { w: 1470, h: 779 }
  const narrow = { w: 919, h: 779 }

  const load = (size: Size) =>
    createState(size, [
      { id: 'work', rect: startupRect('work', 0, size) },
      { id: 'about', rect: startupRect('about', 1, size) },
    ])
  const run = (state: ReturnType<typeof load>, ...actions: Action[]) =>
    actions.reduce(reducer, state)
  const browser = (size: Size): Action => ({ type: 'setBounds', bounds: size })
  const drawn = (state: ReturnType<typeof load>, id: AppId) =>
    effectiveRect(
      state.windows.find((w) => w.id === id)!,
      state.bounds,
    )

  const about = { x: 250, y: 20, w: 430, h: 400 }
  const work = { x: 700, y: 20, w: 600, h: 660 }

  it('narrows a window at the edge before moving it over its neighbour', () => {
    const wideState = load(wide)
    expect(drawn(wideState, 'work')).toEqual(work)

    const medium = run(wideState, browser({ w: 1200, h: 779 }))
    expect(drawn(medium, 'work')).toEqual({ ...work, w: 484 })
    expect(drawn(medium, 'about')).toEqual(about)

    // 320 wide, and 16 short of the 919 edge.
    const small = run(medium, browser(narrow))
    expect(drawn(small, 'work')).toEqual({ ...work, x: 583, w: 320 })
    expect(drawn(small, 'about')).toEqual(about)
  })

  it('gives every window its place and size back when the browser grows again', () => {
    const state = run(load(wide), browser(narrow), browser({ w: 640, h: 400 }), browser(wide))

    expect(drawn(state, 'about')).toEqual(about)
    expect(drawn(state, 'work')).toEqual(work)
  })

  it('fits the windows a small browser starts with, and widens them as it grows', () => {
    const state = load(narrow)
    expect(drawn(state, 'work')).toEqual({ ...work, x: 583, w: 320 })

    expect(drawn(run(state, browser(wide)), 'work')).toEqual(work)
  })

  it('shortens windows to stay above the dock', () => {
    const state = run(load(wide), browser({ w: 1470, h: 468 }))

    for (const id of ['about', 'work'] as const) {
      const { y, h } = drawn(state, id)
      expect(y).toBe(20)
      expect(y + h).toBe(468 - DOCK_RESERVE - 16)
    }
  })

  it('brings a window left hanging off an edge on screen at its own size, and puts it back', () => {
    const parked = run(load(wide), { type: 'move', id: 'about', x: 1300, y: 300 })
    expect(drawn(parked, 'about')).toEqual({ ...about, x: 1300, y: 300 })

    const smaller = run(parked, browser({ w: 1460, h: 779 }))
    // Ten pixels narrower takes ten pixels, not the 260 that hung over.
    expect(drawn(smaller, 'about')).toEqual({ x: 1024, y: 300, w: 420, h: 400 })

    const left = run(load(wide), { type: 'move', id: 'about', x: -200, y: 300 }, browser(narrow))
    expect(drawn(left, 'about')).toEqual({ ...about, x: 0, y: 300 })

    expect(drawn(run(smaller, browser(wide)), 'about')).toEqual({ ...about, x: 1300, y: 300 })
  })

  it('leaves a window the visitor moved where it is while there is room for it', () => {
    const state = run(load(wide), { type: 'move', id: 'work', x: 40, y: 30 }, browser(narrow))

    expect(drawn(state, 'work')).toEqual({ ...work, x: 40, y: 30 })
  })

  // Moving a window the browser had narrowed says nothing about its size, but
  // jumping to full size on the next pixel of a resize would be startling.
  it('widens a window moved in a small browser as the browser grows, up to its full size', () => {
    const moved = run(load(wide), browser(narrow), { type: 'move', id: 'work', x: 260, y: 20 })
    expect(drawn(moved, 'work')).toEqual({ ...work, x: 260, w: 320 })

    expect(drawn(run(moved, browser({ w: 929, h: 779 })), 'work').w).toBe(330)
    expect(drawn(run(moved, browser(wide)), 'work')).toEqual({ ...work, x: 260 })
  })

  it('keeps the size a visitor gave a window in a small browser when it grows', () => {
    const state = run(
      load(wide),
      browser(narrow),
      { type: 'resize', id: 'work', w: 330, h: 500 },
      browser(wide),
    )

    expect(drawn(state, 'work')).toEqual({ x: 583, y: 20, w: 330, h: 500 })
  })

  it('follows the browser while snapped or maximized, and restores to a place that fits', () => {
    let state = run(
      load(wide),
      { type: 'snap', id: 'about', zone: 'left' },
      { type: 'toggleMaximize', id: 'work' },
      browser(narrow),
    )
    expect(drawn(state, 'about')).toEqual({ x: 0, y: 0, w: 459, h: 705 })
    expect(drawn(state, 'work')).toEqual({ x: 0, y: 0, w: 919, h: 705 })

    state = run(state, { type: 'restore', id: 'about' }, { type: 'toggleMaximize', id: 'work' })
    expect(drawn(state, 'about')).toEqual(about)
    expect(drawn(state, 'work')).toEqual({ ...work, x: 583, w: 320 })

    expect(drawn(run(state, browser(wide)), 'work')).toEqual(work)
  })
})
