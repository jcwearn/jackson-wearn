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
  openRect,
  reducer,
  startRect,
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
      state,
    )

  const about = { x: 250, y: 20, w: 430, h: 640 }
  const work = { x: 700, y: 20, w: 600, h: 660 }

  // The dock and the menu bar hold the same apps as the desktop icons, so the
  // icons' space goes before any window gives up size.
  it('slides the windows over the desktop icons before narrowing one', () => {
    const wideState = load(wide)
    expect(drawn(wideState, 'about')).toEqual(about)
    expect(drawn(wideState, 'work')).toEqual(work)

    const medium = run(wideState, browser({ w: 1200, h: 779 }))
    expect(drawn(medium, 'about')).toEqual({ ...about, x: 134 })
    expect(drawn(medium, 'work')).toEqual({ ...work, x: 584 })

    // About is 16 from the left edge and Selected work 16 from the right.
    const small = run(medium, browser(narrow))
    expect(drawn(small, 'about')).toEqual({ ...about, x: 16 })
    expect(drawn(small, 'work')).toEqual({ ...work, x: 466, w: 437 })
  })

  it('narrows a window at the edge before moving it over its neighbour', () => {
    const beside = run(load(wide), browser({ w: 802, h: 779 }))
    expect(drawn(beside, 'work')).toEqual({ ...work, x: 466, w: 320 })

    const over = run(beside, browser({ w: 700, h: 779 }))
    expect(drawn(over, 'work')).toEqual({ ...work, x: 364, w: 320 })
    expect(drawn(over, 'about')).toEqual({ ...about, x: 16 })
  })

  // Closing About frees 450px for Selected work to slide into. Taking it all on
  // the next pixel of a resize would throw the window across the screen.
  it('moves a window no further than the browser edge after another one closes', () => {
    const alone = run(load(wide), browser(narrow), { type: 'close', id: 'about' })
    expect(drawn(alone, 'work')).toEqual({ ...work, x: 466, w: 437 })

    expect(drawn(run(alone, browser({ w: 909, h: 779 })), 'work')).toEqual({
      ...work,
      x: 456,
      w: 437,
    })
  })

  // A minimized window gives its space up, and comes back over the others at the
  // size it had.
  it('uses the space of a minimized window before narrowing another', () => {
    const narrowed = run(load(wide), { type: 'minimize', id: 'about' }, browser(narrow))
    expect(drawn(narrowed, 'work')).toEqual({ ...work, x: 303 })

    const reopened = run(narrowed, { type: 'open', id: 'about', rect: about })
    expect(drawn(reopened, 'about')).toEqual({ ...about, x: 16 })
    expect(drawn(reopened, 'work')).toEqual({ ...work, x: 303 })
  })

  it('reopens a window at full size over the others, and rejoins them in a wide browser', () => {
    const reopened = run(load(wide), { type: 'minimize', id: 'work' }, browser(narrow), {
      type: 'open',
      id: 'work',
      rect: work,
    })
    expect(drawn(reopened, 'work')).toEqual({ ...work, x: 303 })
    expect(drawn(reopened, 'about')).toEqual(about)

    const back = run(reopened, browser(wide))
    expect(drawn(back, 'work')).toEqual(work)
    expect(drawn(back, 'about')).toEqual(about)

    const again = run(back, browser(narrow))
    expect(drawn(again, 'work')).toEqual({ ...work, x: 466, w: 437 })
    expect(drawn(again, 'about')).toEqual({ ...about, x: 16 })
  })

  it('opens a window where it was asked to after the others have slid', () => {
    const state = run(load(wide), browser(narrow), {
      type: 'open',
      id: 'contact',
      rect: { x: 278, y: 48, w: 460, h: 596 },
    })

    expect(drawn(state, 'contact')).toEqual({ x: 278, y: 48, w: 460, h: 596 })
  })

  it('gives every window its place and size back when the browser grows again', () => {
    const state = run(load(wide), browser(narrow), browser({ w: 640, h: 400 }), browser(wide))

    expect(drawn(state, 'about')).toEqual(about)
    expect(drawn(state, 'work')).toEqual(work)
  })

  it('fits the windows a small browser starts with, and widens them as it grows', () => {
    const state = load(narrow)
    expect(drawn(state, 'about')).toEqual({ ...about, x: 16 })
    expect(drawn(state, 'work')).toEqual({ ...work, x: 466, w: 437 })

    const grown = run(state, browser(wide))
    expect(drawn(grown, 'about')).toEqual(about)
    expect(drawn(grown, 'work')).toEqual(work)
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
    // On screen it ends at 1454, 16 from the edge. Ten pixels narrower then
    // slides it ten more, and does not slide or narrow it by the 276 that hung over.
    expect(drawn(smaller, 'about')).toEqual({ ...about, x: 1014, y: 300 })
    expect(drawn(smaller, 'work')).toEqual({ ...work, x: 690 })

    const left = run(load(wide), { type: 'move', id: 'about', x: -200, y: 300 }, browser(narrow))
    expect(drawn(left, 'about')).toEqual({ ...about, x: 0, y: 300 })

    expect(drawn(run(smaller, browser(wide)), 'about')).toEqual({ ...about, x: 1300, y: 300 })
  })

  it('leaves a window the visitor moved where it is while there is room for it', () => {
    const state = run(load(wide), { type: 'move', id: 'work', x: 40, y: 30 }, browser(narrow))

    expect(drawn(state, 'work')).toEqual({ ...work, x: 40, y: 30 })
  })

  // Moving a window the browser had narrowed says nothing about its size, but
  // jumping to full size on the next pixel of a resize would be startling. The
  // 234 that the windows slid comes back with the browser, for this one as well.
  it('widens a window moved in a small browser as it grows, and keeps it beside the others', () => {
    const moved = run(load(wide), browser(narrow), { type: 'move', id: 'work', x: 456, y: 60 })
    expect(drawn(moved, 'work')).toEqual({ ...work, x: 456, y: 60, w: 437 })

    expect(drawn(run(moved, browser({ w: 929, h: 779 })), 'work')).toMatchObject({ x: 456, w: 447 })
    expect(drawn(run(moved, browser(wide)), 'work')).toMatchObject({ x: 690, w: 600 })
  })

  // A window moved while it was narrowed has to be fitted again as it widens.
  it('keeps a window moved in a small browser on screen in a browser between the two', () => {
    const state = run(
      load(wide),
      browser(narrow),
      { type: 'move', id: 'work', x: 466, y: 21 },
      browser(wide),
      { type: 'move', id: 'about', x: 100, y: 20 },
      browser({ w: 1000, h: 779 }),
    )

    // About has room to slide 84 and Selected work slides with it, to end 16 from the edge.
    expect(drawn(state, 'about')).toMatchObject({ x: 16, w: 430 })
    expect(drawn(state, 'work')).toMatchObject({ x: 616, w: 368 })
  })

  it('keeps a window moved in a small browser on screen while the browser grows', () => {
    const state = run(
      load(wide),
      browser(narrow),
      { type: 'move', id: 'about', x: -100, y: 20 },
      { type: 'move', id: 'work', x: 466, y: 21 },
      browser({ w: 1035, h: 779 }),
    )

    // It goes back right with the browser's edge, so there is no room yet to widen.
    expect(drawn(state, 'work')).toMatchObject({ x: 582, w: 437 })
  })

  it('keeps the size a visitor gave a window in a small browser when it grows', () => {
    const state = run(
      load(wide),
      browser(narrow),
      { type: 'resize', id: 'work', w: 330, h: 500 },
      browser(wide),
    )

    expect(drawn(state, 'work')).toEqual({ x: 700, y: 20, w: 330, h: 500 })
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
    expect(drawn(state, 'about')).toEqual({ ...about, x: 16 })
    expect(drawn(state, 'work')).toEqual({ ...work, x: 466, w: 437 })

    expect(drawn(run(state, browser(wide)), 'work')).toEqual(work)
  })
})

// The ask: a lone window stands in the middle at every size, and large screens grow windows
// with the browser. With Tidy off, a window nobody moved is placed from the browser alone.
describe('windows nobody moved, with Tidy off', () => {
  const big = { w: 2560, h: 1293 }
  const load = (size: Size = big) =>
    createState(size, [{ id: 'about', rect: startRect('about', size) }])
  const open = (state: ReturnType<typeof load>, id: AppId) =>
    reducer(state, { type: 'open', id, rect: openRect(id, state.windows, state) })
  const resize = (state: ReturnType<typeof load>, to: Size) =>
    reducer(state, { type: 'setBounds', bounds: to })
  const drawn = (state: ReturnType<typeof load>, id: AppId) =>
    effectiveRect(
      state.windows.find((w) => w.id === id)!,
      state,
    )

  // A window keeps its full size and the browser fits it, so a taller browser gives the height back.
  it('gives About its full height back when the browser grows after another window opens', () => {
    const state = open(load({ w: 1470, h: 700 }), 'terminal')
    expect(drawn(state, 'about').h).toBeLessThan(640)
    const grown = resize(state, { w: 1470, h: 900 })
    expect(drawn(grown, 'about').h).toBe(640)
  })

  it('lifts windows opened low on a large screen to keep their height on a laptop', () => {
    const laptop = resize(open(load(), 'terminal'), { w: 1470, h: 811 })
    expect(drawn(laptop, 'about')).toMatchObject({ y: 81, h: 640 })
    expect(drawn(laptop, 'terminal')).toMatchObject({ y: 341, h: 380 })
  })

  it('lifts windows after the browser narrows first and shortens later', () => {
    const narrow = resize(open(load(), 'terminal'), { w: 1470, h: 1293 })
    const laptop = resize(narrow, { w: 1470, h: 811 })
    expect(drawn(laptop, 'about')).toMatchObject({ y: 81, h: 640 })
    expect(drawn(laptop, 'terminal')).toMatchObject({ y: 341, h: 380 })
  })

  it.each([
    [
      { w: 1100, h: 779 },
      { x: 335, y: 43, w: 430, h: 640 },
    ],
    [
      { w: 1470, h: 779 },
      { x: 520, y: 43, w: 430, h: 640 },
    ],
    [
      { w: 1728, h: 964 },
      { x: 649, y: 135, w: 430, h: 640 },
    ],
    [
      { w: 2560, h: 1293 },
      { x: 1000, y: 300, w: 560, h: 640 },
    ],
  ])('opens About alone in the middle of %j', (size, expected) => {
    expect(load(size).windows[0].rect).toEqual(expected)
  })

  it.each([
    ['a 1728 wide browser', { w: 1728, h: 964 }],
    ['a 2560 wide browser', { w: 2560, h: 1293 }],
  ])('draws a lone About in the middle of a laptop after %s is cut to it', (_, from) => {
    const there = resize(load(from), { w: 1470, h: 779 })
    expect(drawn(there, 'about')).toEqual({ x: 520, y: 43, w: 430, h: 640 })
  })

  it('keeps a lone About in the middle as a laptop narrows', () => {
    const there = resize(load({ w: 1470, h: 779 }), { w: 1100, h: 779 })
    expect(drawn(there, 'about')).toEqual({ x: 335, y: 43, w: 430, h: 640 })
  })

  it.each([2640, 3440, 2480])(
    'does not move About onto the window beside it when the browser goes to %i wide',
    (w) => {
      const state = open(load(), 'work')
      const resized = resize(state, { w, h: 1293 })
      const [about, work] = [drawn(resized, 'about'), drawn(resized, 'work')]
      const apart = about.x + about.w <= work.x || work.x + work.w <= about.x
      expect(apart).toBe(true)
    },
  )

  it('keeps a window opened later where it was put when only the height changes', () => {
    const state = open(load(), 'terminal')
    const placed = drawn(state, 'terminal')
    expect(drawn(resize(state, { w: 2560, h: 1250 }), 'terminal')).toEqual(placed)
  })

  it('returns a window opened later to the pixel after a trip to a laptop width and back', () => {
    const state = open(load(), 'terminal')
    const there = resize(state, { w: 1470, h: 779 })
    expect(drawn(resize(there, big), 'terminal')).toEqual(drawn(state, 'terminal'))
  })

  it('leaves the others as they were when a window opened later closes', () => {
    const state = open(load(), 'work')
    const closed = reducer(open(state, 'terminal'), { type: 'close', id: 'terminal' })
    const to = { w: 2200, h: 1293 }
    for (const id of ['about', 'work'] as const)
      expect(drawn(resize(closed, to), id)).toEqual(drawn(resize(state, to), id))
  })
})

describe('opening with Tidy off on a large screen', () => {
  const big = { w: 2560, h: 1293 }
  const load = (id: AppId) => createState(big, [{ id, rect: startRect(id, big) }])

  it('opens a window at its largest size where that covers nothing', () => {
    const state = load('resume')
    const r = openRect('contact', state.windows, state)
    expect({ w: r.w, h: r.h }).toEqual({ w: 820, h: 680 })
  })

  it('keeps a window opened at its own size at that size on a laptop width', () => {
    // Beside Selected work and Resume there is room for Terminal only at its own size.
    let state = load('about')
    for (const id of ['work', 'resume', 'terminal'] as const)
      state = reducer(state, { type: 'open', id, rect: openRect(id, state.windows, state) })
    const opened = state
    const rectOf = (st: typeof opened) => st.windows.find((w) => w.id === 'terminal')!.rect
    const laptop = reducer(opened, { type: 'setBounds', bounds: { w: 1470, h: 779 } })
    expect(rectOf(opened)).toMatchObject({ w: 560, h: 380 })
    expect(rectOf(laptop)).toMatchObject({ w: 560, h: 380 })
    const back = reducer(laptop, { type: 'setBounds', bounds: big })
    expect(rectOf(back)).toEqual(rectOf(opened))
  })
})
