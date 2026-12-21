// Tidy, the ask: "I'd like the windows to stay tidy", built as the approved plan:
// windows make room for each other, use the desktop icons' space before any of
// them shrinks, and the one used longest ago goes to the dock when none is left.
import { describe, expect, it } from 'vitest'
import { appList, apps, placeWindow, startupRect } from './apps'
import {
  type Action,
  type AppId,
  type DesktopState,
  type Rect,
  DOCK_RESERVE,
  createState,
  dropAt,
  effectiveRect,
  reducer,
} from './windowManager'
import { TILE_MIN, arrange, seams } from './tiling'

// Browser sizes, less the 32px menu bar. 1470x811 is the reporter's.
const sizes = [
  [1920, 1080],
  [1728, 1000],
  [1470, 811],
  [1280, 720],
  [1100, 811],
  [919, 811],
  [760, 811],
  [640, 480],
].map(([w, h]) => ({ w, h: h - 32 }))

const everyApp = appList.map((a) => a.id).filter((id) => id !== 'notfound')

const load = (w: number, h = 811, tidy = true) => {
  const bounds = { w, h: h - 32 }
  return createState(
    bounds,
    (['work', 'about'] as const).map((id, i) => ({ id, rect: startupRect(id, i, bounds) })),
    tidy,
  )
}
const run = (state: DesktopState, ...actions: Action[]) => actions.reduce(reducer, state)
const open =
  (...ids: AppId[]) =>
  (state: DesktopState) =>
    ids.reduce(
      (s, id) => reducer(s, { type: 'open', id, rect: placeWindow(id, s.bounds, s.openCount) }),
      state,
    )
const browser = (w: number, h = 811): Action => ({ type: 'setBounds', bounds: { w, h: h - 32 } })

const find = (state: DesktopState, id: AppId) => state.windows.find((w) => w.id === id)!
const drawn = (state: DesktopState, id: AppId) => effectiveRect(find(state, id), state)
const showing = (state: DesktopState) => state.windows.filter((w) => !w.minimized).map((w) => w.id)
const docked = (state: DesktopState) => state.windows.filter((w) => w.minimized).map((w) => w.id)

const overlap = (a: Rect, b: Rect) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

const expectTidy = (state: DesktopState, when: string) => {
  const rects = showing(state).map((id) => [id, drawn(state, id)] as const)
  for (const [i, [id, r]] of rects.entries()) {
    const at = `${id} ${JSON.stringify(r)} ${when}`
    expect(r.x >= 0 && r.y >= 0, at).toBe(true)
    expect(r.x + r.w, at).toBeLessThanOrEqual(state.bounds.w)
    expect(r.y + r.h, at).toBeLessThanOrEqual(state.bounds.h - DOCK_RESERVE)
    for (const [other, o] of rects.slice(i + 1)) {
      expect(overlap(r, o), `${at} lies over ${other} ${JSON.stringify(o)}`).toBe(false)
    }
  }
}

describe('arranged windows', () => {
  it.each(sizes)('never overlap or leave a $w wide, $h high desktop', (bounds) => {
    let state = load(bounds.w, bounds.h + 32)
    for (const id of everyApp) {
      state = open(id)(state)
      expectTidy(state, `after opening ${id}`)
    }
    for (const id of showing(state).slice(0, 2)) {
      state = run(state, { type: 'close', id })
      expectTidy(state, `after closing ${id}`)
    }
    for (const other of sizes) {
      expectTidy(run(state, { type: 'setBounds', bounds: other }), `resized to ${other.w}`)
    }
  })

  it('keep their own size while the desktop icons still have space to give', () => {
    for (const ids of [
      [],
      ['contact'],
      ['terminal', 'trash'],
      ['resume', 'projects'],
    ] as AppId[][]) {
      let state = open(...ids)(load(1920))
      for (let w = 1920; w >= 640; w -= 10) {
        state = run(state, browser(w))
        const rects = showing(state).map((id) => ({ ...drawn(state, id), own: apps[id].size }))
        if (rects.some((r) => r.w < r.own.w)) {
          expect(Math.min(...rects.map((r) => r.x)), `${ids} at ${w}`).toBe(12)
        }
      }
    }
  })

  // The sizes measured for the plan.
  it('slide over the icons before About or Selected work give up any width', () => {
    const at = (w: number) => {
      const state = load(w)
      return (['about', 'work'] as const).map((id) => [drawn(state, id).x, drawn(state, id).w])
    }
    expect(at(1470)).toEqual([
      [250, 430],
      [700, 600],
    ])
    expect(at(1100)).toEqual([
      [36, 430],
      [486, 600],
    ])
    expect(at(919).map(([, w]) => w)).toEqual([420, 461])
  })

  it('are no smaller than 420 by 260 once they share the space', () => {
    const state = open('projects', 'games', 'resume', 'contact', 'browser', 'terminal')(load(1470))

    expect(showing(state)).toHaveLength(6)
    for (const id of showing(state)) {
      expect(drawn(state, id).w).toBeGreaterThanOrEqual(TILE_MIN.w)
      expect(drawn(state, id).h).toBeGreaterThanOrEqual(TILE_MIN.h)
    }
  })

  it('send the window used longest ago to the dock, and give the new one its place', () => {
    // Four fit at this size. About is used again, so Selected work is the oldest.
    const full = run(open('projects', 'games')(load(919)), { type: 'focus', id: 'about' })
    const place = drawn(full, 'work')

    const state = open('resume')(full)

    expect(docked(state)).toEqual(['work'])
    expect(drawn(state, 'resume')).toEqual(place)
    for (const id of ['about', 'projects', 'games'] as const) {
      expect(drawn(state, id)).toEqual(drawn(full, id))
    }
    // It leaves for the dock from where it stood.
    expect(drawn(state, 'work')).toEqual(place)
  })

  it('grow into the space of one that is closed or minimized', () => {
    const state = open('projects')(load(919))
    const area = (s: DesktopState) =>
      showing(s).reduce((sum, id) => sum + drawn(s, id).w * drawn(s, id).h, 0)

    for (const type of ['close', 'minimize'] as const) {
      const after = run(state, { type, id: 'projects' })
      expect(drawn(after, 'about')).toMatchObject({ w: 420 })
      expect(area(after)).toBeGreaterThan(
        area(state) - drawn(state, 'projects').w * drawn(state, 'projects').h,
      )
      expectTidy(after, type)
    }
  })

  it('go to the dock as the browser shrinks, and come back as it grows', () => {
    const wide = open('projects', 'games', 'resume')(load(1470))
    const narrow = run(wide, browser(640, 480))
    expect(showing(narrow)).toEqual(['resume'])

    const back = run(narrow, browser(1470))
    expect(docked(back)).toEqual([])
    expectTidy(back, 'grown again')
  })

  it('leave one the visitor minimized in the dock as the browser grows', () => {
    const state = run(load(1470), { type: 'minimize', id: 'work' }, browser(919), browser(1470))

    expect(docked(state)).toEqual(['work'])
  })

  it('trade places when one is dropped on another, leaving every gap where it was', () => {
    const state = open('projects', 'games')(load(919))
    const [about, games] = [drawn(state, 'about'), drawn(state, 'games')]

    const drop = dropAt(state, 'about', games.x + 40, games.y + 40)
    expect(drop).toEqual({ kind: 'swap', rect: games, with: 'games' })

    const swapped = run(state, { type: 'swap', id: 'about', with: 'games' })
    expect(drawn(swapped, 'about')).toEqual(games)
    expect(drawn(swapped, 'games')).toEqual(about)
  })

  it('take their own width with them when they trade places side by side', () => {
    const state = run(load(1470), { type: 'swap', id: 'about', with: 'work' })

    expect(drawn(state, 'work')).toMatchObject({ x: 250, w: 600 })
    expect(drawn(state, 'about')).toMatchObject({ x: 870, w: 430 })
  })

  // Side by side at 1470, and sharing the space at 919.
  it.each([1470, 919])('give a neighbour what a dragged gap takes, at %i wide', (w) => {
    const state = load(w, 811)
    const [gap] = seams(state.columns, state.bounds)
    const before = [drawn(state, 'about'), drawn(state, 'work')]
    const by = before[1].w > 420 ? 30 : 0

    const after = run(state, { type: 'dragSeam', from: state.columns, seam: gap, delta: by })

    expect(by).toBeGreaterThan(0)
    expect(drawn(after, 'about')).toEqual({ ...before[0], w: before[0].w + by })
    expect(drawn(after, 'work')).toEqual({
      ...before[1],
      x: before[1].x + by,
      w: before[1].w - by,
    })
  })

  it('never let a dragged gap take a window below the smallest width', () => {
    const state = load(919)
    const [gap] = seams(state.columns, state.bounds)

    const after = run(state, { type: 'dragSeam', from: state.columns, seam: gap, delta: 900 })

    expect(drawn(after, 'work').w).toBe(TILE_MIN.w)
    expectTidy(after, 'gap dragged to the end')
  })

  it('ignore half snapping, and go back to their place from full screen', () => {
    const state = load(1470)
    expect(run(state, { type: 'snap', id: 'about', zone: 'left' })).toBe(state)

    const full = run(state, { type: 'toggleMaximize', id: 'about' })
    expect(drawn(full, 'about')).toEqual({ x: 0, y: 0, w: 1470, h: 779 - DOCK_RESERVE })
    expect(drawn(run(full, { type: 'toggleMaximize', id: 'about' }), 'about')).toEqual(
      drawn(state, 'about'),
    )
  })
})

describe('turning Tidy off', () => {
  const off: Action = { type: 'setTidy', tidy: false }
  const on: Action = { type: 'setTidy', tidy: true }

  it('puts every window back where it floated, after they were arranged', () => {
    const floating = run(load(1470, 811, false), { type: 'move', id: 'work', x: 120, y: 90 })

    const back = run(floating, on, { type: 'swap', id: 'about', with: 'work' }, off)

    expect(drawn(back, 'work')).toEqual({ x: 120, y: 90, w: 600, h: 660 })
    expect(drawn(back, 'about')).toEqual(drawn(floating, 'about'))
  })

  it('fits the floating places to a browser that changed size meanwhile', () => {
    const floating = load(1470, 811, false)

    const arranged = run(floating, on, browser(919), off)
    const never = run(floating, browser(919))

    expect(drawn(arranged, 'about')).toEqual(drawn(never, 'about'))
    expect(drawn(arranged, 'work')).toEqual(drawn(never, 'work'))
  })

  it('brings back what it had sent to the dock, and leaves what the visitor minimized', () => {
    const state = run(
      open('projects', 'games', 'resume')(load(919)),
      { type: 'minimize', id: 'games' },
      off,
    )

    expect(docked(state)).toEqual(['games'])
  })

  it('arranges the floating windows again when it is turned back on', () => {
    const state = run(load(1470, 811, false), { type: 'move', id: 'work', x: 0, y: 0 }, on)

    expectTidy(state, 'turned on')
    expect(drawn(state, 'work').x).toBeLessThan(drawn(state, 'about').x)
  })

  it('leaves the arrangement empty', () => {
    const state = run(load(1470), off)

    expect(arrange(state.columns, state.bounds)).toEqual({})
  })
})
