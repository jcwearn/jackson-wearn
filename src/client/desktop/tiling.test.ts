// Tidy keeps open windows from covering one another. They use the desktop icons'
// space before any of them shrinks, and when none is left the one used longest
// ago goes to the dock.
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
  startRect,
} from './windowManager'
import { type Column, type Seam, TILE_MIN, arrange, edges, insert, remove, seams } from './tiling'

// Browser sizes, less the 32px menu bar.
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

  it('keep their own size on a laptop while the desktop icons still have space to give', () => {
    for (const ids of [
      [],
      ['contact'],
      ['terminal', 'trash'],
      ['resume', 'projects'],
    ] as AppId[][]) {
      let state = open(...ids)(load(1920))
      // Wider than this the windows stand centred, clear of the left edge.
      for (let w = 1728; w >= 640; w -= 10) {
        state = run(state, browser(w))
        const rects = showing(state).map((id) => ({ ...drawn(state, id), own: apps[id].size }))
        if (rects.some((r) => r.w < r.own.w)) {
          expect(Math.min(...rects.map((r) => r.x)), `${ids} at ${w}`).toBe(12)
        }
      }
    }
  })

  // Side by side at their own 430 and 600 until even the icons' space runs short.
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

  it('leave the docked ones there as the browser gets smaller', () => {
    let state = open('projects', 'games', 'resume', 'contact', 'browser', 'terminal')(load(1470))
    const waiting = docked(state)
    for (const id of showing(state).slice(0, 4)) state = run(state, { type: 'close', id })

    // Four fit at this size where six did, which is room enough for those two.
    const narrower = run(state, browser(1280))

    expect(waiting).toHaveLength(2)
    expect(docked(narrower)).toEqual(waiting)
    expect(docked(run(narrower, browser(1470)))).toEqual([])
  })

  it('keep the place of a full-screen window while the browser changes size', () => {
    const full = run(load(1470), { type: 'toggleMaximize', id: 'work' })

    const back = run(full, browser(919), { type: 'toggleMaximize', id: 'work' })

    expect(drawn(back, 'work').x).toBeGreaterThan(drawn(back, 'about').x)
  })

  it('leave full screen when a smaller browser sends them to the dock', () => {
    const full = run(open('projects', 'games', 'resume')(load(1470)), {
      type: 'toggleMaximize',
      id: 'work',
    })

    const small = run(full, browser(640, 480))
    expect(docked(small)).toContain('work')

    expect(drawn(open('work')(small), 'work').w).toBeLessThan(640)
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

  // Side by side at 1470, and sharing the space at 919. At 1920 three side by side lie over
  // the icons, where a drag slid the row along under the pointer instead (a bug report).
  it.each([
    ['side by side at 1470', load(1470)],
    ['sharing the space at 919', load(919)],
    ['three side by side over the icons at 1920', open('projects')(load(1920, 970))],
  ])('give a neighbour what a dragged gap takes, %s', (_, state) => {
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

  // At 1920 About, Selected work and Projects stand 430, 600 and 720 wide with 20 between,
  // ending 14 from the right edge, so the row starts at 116. A bug report: the next drag gave
  // back what a gap had traded, and the row slid.
  it('keep a traded width while another gap or a corner is dragged', () => {
    const state = open('projects')(load(1920, 970))
    const [first, second] = seams(state.columns, state.bounds)
    const traded = run(
      state,
      { type: 'dragSeam', from: state.columns, seam: first, delta: 30 },
      { type: 'settle' },
    )
    expect(drawn(traded, 'about')).toMatchObject({ x: 116, w: 460 })

    const gap = run(traded, { type: 'dragSeam', from: traded.columns, seam: second, delta: 30 })
    expect(drawn(gap, 'about')).toMatchObject({ x: 116, w: 460 })

    const corner = run(traded, {
      type: 'resizeTile',
      from: traded.columns,
      id: 'projects',
      w: -30,
      h: 0,
    })
    expect(drawn(corner, 'about')).toMatchObject({ x: 116, w: 460 })
  })

  it('never let a dragged gap take a window below the smallest width', () => {
    const state = load(919)
    const [gap] = seams(state.columns, state.bounds)

    const after = run(state, { type: 'dragSeam', from: state.columns, seam: gap, delta: 900 })

    expect(drawn(after, 'work').w).toBe(TILE_MIN.w)
    expectTidy(after, 'gap dragged to the end')
  })

  it('stop a gap dragged between rows where the window below is 260 high', () => {
    const state = open('projects', 'games')(load(919))
    const gap = seams(state.columns, state.bounds).find((s) => s.kind === 'row' && s.col === 0)!
    const [above, below] = state.columns[0].items.map((i) => i.id)
    expect(drawn(state, above)).toMatchObject({ y: 12, h: 340 })

    const after = run(state, { type: 'dragSeam', from: state.columns, seam: gap, delta: 900 })

    expect(drawn(after, above)).toMatchObject({ y: 12, h: 420 })
    expect(drawn(after, below)).toMatchObject({ y: 444, h: 260 })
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

  it('sends a window to the dock from where it floats when turned on again', () => {
    const floating = run(open('projects', 'games', 'resume')(load(919)), off)
    const place = drawn(floating, 'work')

    const again = run(floating, on)

    expect(docked(again)).toEqual(['work'])
    expect(drawn(again, 'work')).toEqual(place)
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

/** A whole drag of one window's corner or free edge, let go at the end. */
const drag =
  (id: AppId, w: number, h: number) =>
  (state: DesktopState): DesktopState =>
    run(state, { type: 'resizeTile', from: state.columns, id, w, h }, { type: 'settle' })
const size = (state: DesktopState, id: AppId) => {
  const { w, h } = drawn(state, id)
  return [w, h]
}
const across = (state: DesktopState, id: AppId) => {
  const { x, w } = drawn(state, id)
  return [x, w]
}

// The resize rules approved for tidy windows: the corner and free edges size one
// window, the gap trades between two, and a chosen size lasts until it is closed.
describe('resizing an arranged window', () => {
  // At 1470 About is 430 by 640 at 250, Selected work 600 by 660 at 700, and 156 is free.
  it('moves the windows beside it along, then takes their width down to 420', () => {
    const state = load(1470)

    const within = drag('about', 100, 0)(state)
    expect(across(within, 'about')).toEqual([250, 530])
    expect(across(within, 'work')).toEqual([800, 600])

    const past = drag('about', 300, 0)(state)
    expect(across(past, 'about')).toEqual([250, 730])
    expect(across(past, 'work')).toEqual([1000, 456])

    const most = drag('about', 900, 0)(state)
    expect(across(most, 'about')).toEqual([250, 766])
    expect(across(most, 'work')).toEqual([1036, 420])
  })

  it('holds the row where it started until the drag ends', () => {
    // At 1100 the row covers the icons, from 36.
    const state = load(1100)

    const held = run(state, { type: 'resizeTile', from: state.columns, id: 'work', w: -100, h: 0 })
    expect(across(held, 'work')).toEqual([486, 500])

    // Narrower, the row has room to stand further from them.
    expect(across(run(held, { type: 'settle' }), 'work')).toEqual([586, 500])
  })

  it('stays between 420 by 260 and the height of the space', () => {
    expect(size(drag('about', -900, -900)(load(1470)), 'about')).toEqual([420, 260])
    expect(size(drag('about', 0, 900)(load(1470)), 'about')).toEqual([430, 685])
  })

  it('gives only the last window a free right edge, and each a free bottom one', () => {
    const state = load(1470)

    expect(edges(state.columns, state.bounds).map((e) => `${e.kind} ${e.id}`)).toEqual([
      'bottom about',
      'bottom work',
      'right work',
    ])
  })

  it('brings a bottom edge level with a neighbour within 8px of it', () => {
    // Selected work ends 660 down.
    expect(size(drag('about', 0, 12)(load(1470)), 'about')).toEqual([430, 660])
    expect(size(drag('about', 0, 11)(load(1470)), 'about')).toEqual([430, 651])
  })

  it('does the same from the keyboard for a window on its own', () => {
    const alone = run(load(1470), { type: 'close', id: 'work' })

    const state = run(alone, { type: 'grow', id: 'about', w: 24, h: -24 })

    expect(size(state, 'about')).toEqual([454, 616])
  })

  it('leaves Trash its own smaller size', () => {
    const alone = run(open('trash')(load(1470)), { type: 'close', id: 'about' })
    const trash = run(alone, { type: 'close', id: 'work' })

    expect(size(drag('trash', -900, -900)(trash), 'trash')).toEqual([360, 240])
  })

  // 919 is too narrow for About and Selected work to stand at their own widths.
  it('moves the gap from a side with a window beyond it, where the space is shared', () => {
    const state = drag('about', 20, 0)(load(919))

    expect(size(state, 'about')).toEqual([440, 693])
    expect(size(state, 'work')).toEqual([441, 693])
  })

  it('changes only one window by a free side, where the space is shared', () => {
    const state = load(919)

    expect(size(drag('work', -30, 0)(state), 'work')).toEqual([431, 693])
    const shorter = drag('about', 0, -200)(state)
    expect(size(shorter, 'about')).toEqual([420, 493])
    expect(size(shorter, 'work')).toEqual([461, 693])
  })

  // Letting go must not change what the drag showed, whether or not the icons come clear.
  it('keeps what a free side of shared space showed once it is let go', () => {
    const two = run(open('games')(load(1470)), { type: 'close', id: 'about' })
    const [gap] = seams(two.columns, two.bounds)
    // Selected work takes 300 from Games, so the two no longer fit clear of the icons.
    const traded = run(two, { type: 'dragSeam', from: two.columns, seam: gap, delta: 300 })
    const w = 420 - drawn(traded, 'games').w
    const held = run(traded, { type: 'resizeTile', from: traded.columns, id: 'games', w, h: 0 })
    const released = run(held, { type: 'settle' })

    expect([size(held, 'work')[0], size(held, 'games')[0]]).toEqual([896, 420])
    expect([size(released, 'work')[0], size(released, 'games')[0]]).toEqual([896, 420])
  })

  it('takes from a neighbour by keyboard only when no free space lies beside it', () => {
    // Selected work, the last of two sharing 919, is first narrowed to leave room beside it.
    const narrowed = drag('work', -30, 0)(load(919))

    const grown = run(narrowed, { type: 'grow', id: 'work', w: 24, h: 0 })
    expect([size(grown, 'about')[0], size(grown, 'work')[0]]).toEqual([420, 455])

    const past = run(narrowed, { type: 'grow', id: 'work', w: 54, h: 0 })
    expect([size(past, 'about')[0], size(past, 'work')[0]]).toEqual([420, 461])
  })

  it('gives a window taking another place its own share of the width', () => {
    // About widened until Selected work is down to 420, which Projects then replaces.
    const traded = drag('about', 900, 0)(load(1280, 640))
    expect(drawn(traded, 'work').w).toBe(420)

    expect(drawn(open('projects')(traded), 'projects').w).toBe(672)
  })

  it('forgets traded and given up widths once a window joins or leaves a column', () => {
    const bounds = { w: 919, h: 779 }
    const traded = [
      { items: [{ id: 'about' as const }, { id: 'projects' as const }], w: 460 },
      { items: [{ id: 'work' as const }, { id: 'games' as const }], w: 420, used: 892 },
    ]
    const widths = (cols: Column[]) => cols.map((c) => [c.w, c.used])
    const none = [
      [undefined, undefined],
      [undefined, undefined],
    ]

    expect(widths(remove(traded, 'about', bounds))).toEqual(none)
    const room = remove(traded, 'about', bounds).map((c, i) => ({
      ...c,
      ...traded[i],
      items: c.items,
    }))
    expect(widths(insert(room, { id: 'resume' }, bounds)!)).toEqual(none)
  })
})

describe('a chosen size', () => {
  // About made 500 wide and 500 high; Selected work moves along.
  const chosen = () => drag('about', 70, -140)(load(1470))
  const close = (id: AppId): Action => ({ type: 'close', id })

  it('stays while another window opens and closes, if everything fits', () => {
    const wide = run(chosen(), browser(1920))

    const three = open('contact')(wide)
    expect(size(three, 'about')).toEqual([500, 500])
    expect(size(run(three, close('contact')), 'about')).toEqual([500, 500])
  })

  it('gives way while there is no room, and comes back', () => {
    const three = open('contact')(chosen())
    expect(size(three, 'about')).not.toEqual([500, 500])

    expect(size(run(three, close('contact')), 'about')).toEqual([500, 500])
  })

  it('comes back from the dock, full screen, a swap and Tidy turned off', () => {
    const full: Action = { type: 'toggleMaximize', id: 'about' }
    const after = [
      open('about')(run(chosen(), { type: 'minimize', id: 'about' })),
      run(chosen(), full, full),
      run(chosen(), { type: 'swap', id: 'about', with: 'work' }),
      run(chosen(), { type: 'setTidy', tidy: false }, { type: 'setTidy', tidy: true }),
    ]

    for (const state of after) expect(size(state, 'about')).toEqual([500, 500])
  })

  it('narrows with a smaller browser and returns with a larger one', () => {
    const small = run(chosen(), browser(919))
    expect(drawn(small, 'about').w).toBeLessThan(500)

    expect(size(run(small, browser(1470)), 'about')).toEqual([500, 500])
  })

  it('is forgotten when the window is closed', () => {
    const again = open('about')(run(chosen(), close('about')))

    expect(size(again, 'about')).toEqual([430, 640])
  })

  // 900 and 1000 wide need the icons' space at 1920, though 430 and 600 would not.
  it('covers the desktop icons before any of it is given up', () => {
    const big = drag('work', 400, 0)(drag('about', 470, 0)(load(2560)))

    const small = run(big, browser(1920))

    expect(Math.min(drawn(small, 'about').x, drawn(small, 'work').x)).toBe(12)
  })

  it('keeps a width given by a free side of shared space', () => {
    const narrowed = drag('work', -30, 0)(load(919))

    expect(size(run(narrowed, browser(1470)), 'work')).toEqual([431, 660])
  })

  it('keeps the height given to a window stacked in a column', () => {
    const four = open('projects', 'games')(load(919))
    const [above, below] = four.columns[0].items.map((i) => i.id)

    const shorter = drag(below, 0, -40)(four)
    expect(drawn(shorter, below).h).toBe(300)

    expect(drawn(run(shorter, close(above)), below).h).toBe(300)
  })
})

describe('random drags of corners, edges and gaps', () => {
  // A fixed seed, so a failure names a journey that can be run again.
  let seed = 7
  const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647
  const pick = <T>(list: T[]) => list[Math.floor(rnd() * list.length)]

  it('keep windows apart and on screen, with the dragged one staying put', () => {
    for (let n = 0; n < 60; n++) {
      let state = load(1470)
      for (let k = 0; k < 12; k++) {
        const up = showing(state)
        const act = rnd()
        if (act < 0.2) state = open(pick(everyApp))(state)
        else if (act < 0.3 && up.length > 1) state = run(state, { type: 'close', id: pick(up) })
        else if (act < 0.4) state = run(state, { type: 'setBounds', bounds: pick(sizes) })
        else if (act < 0.5) {
          const gaps = seams(state.columns, state.bounds)
          const delta = Math.round(rnd() * 600 - 300)
          if (gaps.length) {
            state = run(state, { type: 'dragSeam', from: state.columns, seam: pick(gaps), delta })
          }
        } else {
          const id = pick(up)
          const before = drawn(state, id)
          const w = Math.round(rnd() * 900 - 450)
          const h = Math.round(rnd() * 700 - 350)
          const held = run(state, { type: 'resizeTile', from: state.columns, id, w, h })
          expect([drawn(held, id).x, drawn(held, id).y]).toEqual([before.x, before.y])
          expectTidy(held, `dragging ${id} by ${w}, ${h} in journey ${n}`)
          state = run(held, { type: 'settle' })
          for (const other of showing(state)) {
            const at = `${other} let go in journey ${n}`
            expect(size(state, other), at).toEqual(size(held, other))
          }
        }
        expectTidy(state, `after step ${k} of journey ${n}`)
      }
    }
  })
})

// The ask: tiling and tidying must work well on a larger screen too.
describe('random sessions on screens larger than a laptop’s', () => {
  // Real browser sizes: full screen and windowed, up to a 4K monitor.
  const screens = [
    [1800, 1000],
    [1920, 970],
    [2060, 1208],
    [2240, 1150],
    [2560, 1325],
    [3440, 1325],
    [3840, 2050],
  ].map(([w, h]) => ({ w, h: h - 32 }))

  /** Every side of every window, with the two that meet at the gap marked as free to move. */
  const sides = (state: DesktopState, gap: Seam) =>
    state.columns.flatMap((c, i) =>
      c.items.map(({ id }, j) => {
        const { x, y, w, h } = drawn(state, id)
        const all = { id, left: x, top: y, right: x + w, bottom: y + h }
        const [near, far] = gap.kind === 'col' ? ['right', 'left'] : ['bottom', 'top']
        const at = gap.kind === 'col' ? i - gap.col : i === gap.col ? j - gap.item : NaN
        return at === 0 ? { ...all, [near]: 'gap' } : at === 1 ? { ...all, [far]: 'gap' } : all
      }),
    )

  // A fixed seed per session, so that a failure replays.
  const random = (seed: number) => () =>
    (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff

  it('keep windows apart, on screen and usable, holding a resized corner and all but a dragged gap', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const next = random(seed)
      const pick = <T>(list: readonly T[]) => list[Math.floor(next() * list.length)]
      const spread = (most: number) => Math.round((next() - 0.5) * 2 * most)
      const bounds = pick(screens)
      let state = createState(bounds, [{ id: 'about', rect: startRect('about', bounds) }], true)
      for (let step = 0; step < 25; step++) {
        const up = showing(state)
        const id = up.length ? pick(up) : 'about'
        const roll = next()
        const when = `in session ${seed}, step ${step}`
        if (roll < 0.35) {
          state = open(pick(everyApp))(state)
        } else if (roll < 0.45) {
          state = run(state, { type: 'close', id })
        } else if (roll < 0.5) {
          state = run(state, { type: 'minimize', id })
        } else if (roll < 0.62) {
          state = run(state, { type: 'setBounds', bounds: pick(screens) })
        } else if (roll < 0.72 && up.length > 1) {
          state = run(state, { type: 'swap', id, with: pick(up.filter((o) => o !== id)) })
        } else if (roll < 0.86 && up.length) {
          const before = drawn(state, id)
          state = run(state, {
            type: 'resizeTile',
            from: state.columns,
            id,
            w: spread(400),
            h: spread(300),
          })
          for (const now of [state, run(state, { type: 'settle' })]) {
            // Letting go may settle a window elsewhere; while held, its corner stays.
            if (now === state) {
              expect([drawn(now, id).x, drawn(now, id).y], when).toEqual([before.x, before.y])
            }
            expectTidy(now, when)
          }
          state = run(state, { type: 'settle' })
        } else if (roll < 0.94) {
          const gaps = seams(state.columns, state.bounds)
          if (gaps.length) {
            const gap = pick(gaps)
            const before = sides(state, gap)
            state = run(state, {
              type: 'dragSeam',
              from: state.columns,
              seam: gap,
              delta: spread(250),
            })
            // While held, only the two sides that meet at the gap move (a bug report at 1920).
            expect(sides(state, gap), `dragging ${gap.kind} gap ${gap.col} ${when}`).toEqual(before)
          }
        } else if (up.length) {
          state = run(state, { type: 'grow', id, w: pick([24, -24]), h: pick([24, -24]) })
        }
        expectTidy(state, when)
        for (const shown of showing(state).filter((o) => o !== 'trash' && o !== 'notfound')) {
          // share() rounds down, which can cost a pixel.
          expect(drawn(state, shown).w, `${shown} ${when}`).toBeGreaterThanOrEqual(TILE_MIN.w - 1)
          expect(drawn(state, shown).h, `${shown} ${when}`).toBeGreaterThanOrEqual(TILE_MIN.h - 2)
        }
      }
    }
  })
})
