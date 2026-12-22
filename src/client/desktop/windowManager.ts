// The desktop's window state, kept as a pure reducer so dragging, snapping and
// restoring can be tested without a browser. Nothing here touches the DOM.

import { apps, growth, placeWindow, sizeOn } from './apps'
import {
  type Column,
  type Seam,
  DOCK_RESERVE,
  arrange,
  capacity,
  dragSeam,
  grow,
  insert,
  needsRegroup,
  remove,
  replace,
  resize,
  settle,
  swap,
} from './tiling'

export { DOCK_RESERVE }

export type AppId =
  | 'about'
  | 'work'
  | 'projects'
  | 'resume'
  | 'contact'
  | 'terminal'
  | 'browser'
  | 'trash'
  | 'games'
  | 'notfound'

export type Rect = { x: number; y: number; w: number; h: number }
export type Size = { w: number; h: number }
export type SnapZone = 'left' | 'right' | 'full'
export type Mode = 'normal' | 'left' | 'right' | 'full'

export type WindowState = {
  id: AppId
  /**
   * Where the window was put. While it floats, what is drawn is normalRect: a
   * browser too small for this rectangle fits the window without forgetting it,
   * so growing the browser gives it back. Tidy draws it where it arranges it.
   */
  rect: Rect
  /** How far the desktop had slid when it was put there. */
  slid: number
  /** Set once the visitor has put it there, rather than the site. */
  placed?: {
    /** The space it was in at the time. */
    bounds: Size
    /** The size it was before a small browser took some, which a move does not give up. */
    full: Size
  }
  /**
   * The browser was resized while it was minimized, so the others took its space.
   * It comes back over them, and moves further over them before it narrows.
   */
  apart?: boolean
  /**
   * Where and in which space the window was opened. While nobody has moved it, every resize
   * places it from this and the new browser alone, so no resize depends on the one before.
   * For the startup window it is where the page put it, reset to where it stands when another opens.
   */
  origin: { rect: Rect; bounds: Size }
  /** The one window the site opened by itself: wider than 900 px it stands in the middle until another window opens. */
  first?: boolean
  /** Sent to the dock by the arrangement, so it comes back when the browser grows. */
  auto?: boolean
  /** The size the visitor gave it while Tidy is on, kept until it is closed. */
  size?: Partial<Size>
  /** Where the arrangement last drew it, which is where it flies to the dock from. */
  last?: Rect
  mode: Mode
  minimized: boolean
  z: number
}

export type DesktopState = {
  windows: WindowState[]
  /** The space windows live in: the viewport below the menu bar. */
  bounds: Size
  /** How far left the windows have slid together, over the desktop icons, to stay full size. */
  slide: number
  nextZ: number
  /** Bumps whenever something is opened, so the opened window can take focus. */
  openCount: number
  /** While on, the site arranges the windows and each one's own place is only remembered. */
  tidy: boolean
  /** The arrangement, left to right. Empty while Tidy is off. */
  columns: Column[]
  /** Bumps whenever windows are rearranged in one step, so that they glide. */
  shuffles: number
}

/** What a window's drawn place depends on besides the window. */
type Space = Pick<DesktopState, 'bounds' | 'slide'> &
  Partial<Pick<DesktopState, 'tidy' | 'columns'>>
export const MIN_SIZE: Size = { w: 300, h: 200 }
/** How close to an edge the pointer must be on release to snap. */
export const SNAP_EDGE = 10
/** The part of a window a drag must leave on screen, so it can always be grabbed. */
const KEEP_VISIBLE = 96
/** Space kept between a window and a browser edge that moved it. */
const EDGE_GAP = 16
/** A window gives up size down to this before it moves over its neighbour. */
const SNUG: Size = { w: 320, h: 240 }

export const frame = (bounds: Size): Size => ({
  w: bounds.w,
  h: Math.max(bounds.h - DOCK_RESERVE, MIN_SIZE.h),
})

/** The rectangle a snapped or maximized window fills. */
export function zoneRect(zone: SnapZone, bounds: Size): Rect {
  const { w, h } = frame(bounds)
  if (zone === 'full') return { x: 0, y: 0, w, h }
  const half = Math.floor(w / 2)
  return zone === 'left' ? { x: 0, y: 0, w: half, h } : { x: half, y: 0, w: w - half, h }
}

/** Which zone, if any, the pointer is asking for. Corners favour the top edge. */
export function snapZoneAt(px: number, py: number, bounds: Size): SnapZone | null {
  if (py <= SNAP_EDGE) return 'full'
  if (px <= SNAP_EDGE) return 'left'
  if (px >= bounds.w - SNAP_EDGE) return 'right'
  return null
}

export function clampRect(rect: Rect, bounds: Size): Rect {
  const w = Math.min(Math.max(rect.w, MIN_SIZE.w), Math.max(bounds.w, MIN_SIZE.w))
  const h = Math.min(Math.max(rect.h, MIN_SIZE.h), Math.max(bounds.h, MIN_SIZE.h))
  const x = Math.min(Math.max(rect.x, KEEP_VISIBLE - w), bounds.w - KEEP_VISIBLE)
  const y = Math.min(Math.max(rect.y, 0), Math.max(bounds.h - 40, 0))
  return { x, y, w, h }
}

/** The space a window has to be inside: clear of the browser's edges and the dock. */
const room = (bounds: Size): Size => ({
  w: Math.max(bounds.w - EDGE_GAP, MIN_SIZE.w),
  h: Math.max(bounds.h - DOCK_RESERVE - EDGE_GAP, MIN_SIZE.h),
})

/** One axis of a fit: shrink to snug, then move, then shrink the rest of the way. */
function fitSpan(start: number, size: number, limit: number, snug: number): [number, number] {
  const fitted = Math.min(Math.max(limit - start, Math.min(size, snug)), size, limit)
  return [Math.min(start, limit - fitted), fitted]
}

/**
 * Where a window starts from as the browser shrinks. One the visitor left hanging
 * off an edge first comes wholly on screen at the size it has: shrinking it by the
 * part that hung over would squash a window there is room for.
 */
const inside = ({ rect, placed }: WindowState, axis: keyof Size): number => {
  const start = axis === 'w' ? rect.x : rect.y
  return placed ? Math.min(start, Math.max(room(placed.bounds)[axis] - rect[axis], 0)) : start
}

/**
 * The slide that keeps every open window at full size, or as much of it as there
 * is room for: the free space left of the leftmost one. They slide together, so
 * the ones side by side stay so. A snapped window counts as well: restoring it
 * does not change the slide, so it would come back over a window that had slid
 * into its place. A minimized one gives its space up, so none narrows beside it.
 */
function slideFor(all: WindowState[], bounds: Size): number {
  const windows = all.filter((w) => !w.minimized)
  if (windows.length === 0) return 0
  const free = Math.min(...windows.map((w) => w.rect.x + w.slid)) - EDGE_GAP
  const right = Math.max(
    ...windows.map((w) => w.slid + inside(w, 'w') + Math.max(w.placed?.full.w ?? 0, w.rect.w)),
  )
  return Math.max(Math.min(right - room(bounds).w, free), 0)
}

/**
 * The slide after a resize. It goes only the way the browser's edge went, and no
 * further than it, because what the visitor did since the last resize (closing a
 * window, dragging one) can change slideFor by any amount, and the windows would
 * jump by that on the first pixel.
 */
function nextSlide({ windows, bounds, slide }: DesktopState, to: Size): number {
  const target = slideFor(windows, to)
  const grown = to.w - bounds.w
  return grown < 0
    ? Math.min(Math.max(target, slide), slide - grown)
    : Math.max(Math.min(target, slide), slide - grown)
}

/**
 * The rectangle of a window that is not snapped, fitted to the browser.
 *
 * In a browser narrower than the one the visitor put it in, it lies wholly between
 * the sides; in a shorter one, wholly above the dock. Otherwise it may hang off an
 * edge or lie under the dock by as much as they left it, and no more. If it was
 * moved while a small browser had it narrowed, it widens only by as much as the
 * browser does, so it never jumps to full size on the first pixel.
 */
export function normalRect(win: WindowState, { bounds, slide }: Space): Rect {
  const { rect, slid, placed } = win
  const now = room(bounds)
  const then = placed && room(placed.bounds)
  // Never past the gap at the left edge, nor on from where it was put beyond that.
  const slideFrom = (x: number) => Math.max(x + slid - slide, Math.min(x, EDGE_GAP))
  const span = (axis: keyof Size, from: (start: number) => number, snug: number) => {
    const size = rect[axis]
    const grown = then ? now[axis] - then[axis] : -1
    if (!then || !placed || grown < 0) {
      return fitSpan(Math.max(from(inside(win, axis)), 0), size, now[axis], snug)
    }
    const start = axis === 'w' ? rect.x : rect.y
    const wider = Math.min(Math.max(placed.full[axis], size), size + grown)
    const over = Math.max(start + size - then[axis], 0)
    return fitSpan(from(start), wider, now[axis] + over, snug)
  }
  const [x, w] = span('w', slideFrom, win.apart ? now.w - EDGE_GAP : SNUG.w)
  const [y, h] = span('h', (start) => start, SNUG.h)
  return { x, y, w, h }
}

/** Whether a window stays apart from the others. Back at the width it has beside them, it rejoins. */
const staysApart = (win: WindowState, space: Space): boolean =>
  win.minimized ||
  (!!win.apart && normalRect(win, space).w > normalRect({ ...win, apart: false }, space).w)

/** What a window is actually drawn at, whatever its mode. */
export function effectiveRect(win: WindowState, space: Space): Rect {
  if (win.mode !== 'normal') return zoneRect(win.mode, space.bounds)
  if (space.tidy) {
    const arranged = arrange(space.columns ?? [], space.bounds)[win.id] ?? win.last
    if (arranged) return arranged
  }
  return normalRect(win, space)
}

/** What letting go of a dragged window at this point would do while Tidy is on. */
export type Drop = { kind: 'full' | 'home'; rect: Rect } | { kind: 'swap'; rect: Rect; with: AppId }

export function dropAt(state: DesktopState, id: AppId, px: number, py: number): Drop | null {
  if (py <= SNAP_EDGE) return { kind: 'full', rect: zoneRect('full', state.bounds) }
  const rects = arrange(state.columns, state.bounds)
  const home = rects[id]
  if (!home) return null
  // Half the gap counts as the window, so there is no dead strip between two.
  const near = 6
  const under = (Object.entries(rects) as [AppId, Rect][]).find(
    ([, r]) =>
      px >= r.x - near && px < r.x + r.w + near && py >= r.y - near && py < r.y + r.h + near,
  )
  return under && under[0] !== id
    ? { kind: 'swap', rect: under[1], with: under[0] }
    : { kind: 'home', rect: home }
}

/**
 * Where a snapped window goes when it is dragged away: its old size, with the
 * pointer at the same fraction along the title bar, so it comes away under the
 * cursor instead of jumping.
 */
export function restoredRect(win: WindowState, px: number, py: number, space: Space): Rect {
  const rect = normalRect(win, space)
  if (win.mode === 'normal') return rect
  const from = zoneRect(win.mode, space.bounds)
  const fraction = from.w > 0 ? (px - from.x) / from.w : 0.5
  return clampRect({ ...rect, x: px - rect.w * fraction, y: Math.max(py - 16, 0) }, space.bounds)
}

/** Where the windows the site opens by itself stand: side by side, floating or arranged. */
export function startRects(ids: AppId[], bounds: Size): Rect[] {
  const rects = arrange(
    ids.map((id) => ({ items: [{ id }] })),
    bounds,
  )
  return ids.map((id) => rects[id]!)
}

/** Where the window the site opens by itself stands: in the middle of a desktop, in the corner of a small browser. */
export function startRect(id: AppId, bounds: Size): Rect {
  const rect = bounds.w > 900 ? startRects([id], bounds)[0] : placeWindow(id, bounds, 0)
  // The full height, which normalRect fits to the browser, so a taller browser gives it back.
  return { ...rect, h: sizeOn(id, bounds).h }
}

const overlap = (a: Rect, b: Rect) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))

/** The top edge and the icons' side a window opened on a large screen keeps clear of. */
const OPEN = { x: 214, y: 20, gap: 20 }

/**
 * Where a window opens on a large screen while Tidy is off: where it covers the least of
 * the open ones, and nearest the middle of the screen among places as good as each other.
 */
export function openRect(id: AppId, windows: WindowState[], space: Space): Rect {
  const { bounds } = space
  const there = windows
    .filter((o) => !o.minimized && o.id !== id)
    .map((o) => effectiveRect(o, space))
  const within = (n: number, a: number, b: number) => Math.round(Math.min(Math.max(n, a), b))
  let best: { covered: number; score: number; rect: Rect } | undefined
  // At its own size it may fit where the size it would like does not.
  for (const { w, h } of [sizeOn(id, bounds), apps[id].size]) {
    let found: typeof best
    const size = {
      w: Math.min(w, room(bounds).w - OPEN.x),
      h: Math.min(h, room(bounds).h - OPEN.y),
    }
    const right = Math.max(room(bounds).w - size.w, OPEN.x)
    const bottom = Math.max(room(bounds).h - size.h, OPEN.y)
    const xs = [OPEN.x, right, (bounds.w - size.w) / 2]
    const ys = [OPEN.y, bottom, (OPEN.y + bottom) / 2]
    for (const r of there) {
      xs.push(r.x, r.x + r.w + OPEN.gap, r.x - OPEN.gap - size.w, r.x + 28)
      ys.push(r.y, r.y + r.h + OPEN.gap, r.y - OPEN.gap - size.h, r.y + 28)
    }
    for (const x of new Set(xs.map((n) => within(n, OPEN.x, right)))) {
      for (const y of new Set(ys.map((n) => within(n, OPEN.y, bottom)))) {
        const rect = { x, y, ...size }
        // A covered title bar can no longer be grabbed, which is worse than a covered body.
        const covered = there.reduce(
          (n, r) => n + overlap(rect, r) + 6 * overlap(rect, { ...r, h: 38 }),
          0,
        )
        const off = Math.hypot(x + size.w / 2 - bounds.w / 2, y + size.h / 2 - room(bounds).h / 2)
        const score = covered + off
        if (!found || score < found.score) found = { covered, score, rect: { ...rect, h } }
      }
    }
    // The size it would like stays unless its best spot covers more than the own size's.
    if (found && (!best || found.covered < best.covered)) best = found
  }
  return best!.rect
}

export type Action =
  | { type: 'open'; id: AppId; rect: Rect }
  | { type: 'close'; id: AppId }
  | { type: 'focus'; id: AppId }
  | { type: 'minimize'; id: AppId }
  | { type: 'toggleMaximize'; id: AppId }
  | { type: 'snap'; id: AppId; zone: SnapZone }
  /** Back from a snap or maximize to where the window was put. */
  | { type: 'restore'; id: AppId }
  | { type: 'move'; id: AppId; x: number; y: number }
  | { type: 'resize'; id: AppId; w: number; h: number }
  /** First movement of a drag on a snapped window: restore its size under the pointer. */
  | { type: 'restoreAt'; id: AppId; px: number; py: number }
  | { type: 'setBounds'; bounds: Size }
  | { type: 'setTidy'; tidy: boolean }
  | { type: 'swap'; id: AppId; with: AppId }
  /** A gap dragged by `delta` from where the arrangement was when it was picked up. */
  | { type: 'dragSeam'; from: Column[]; seam: Seam; delta: number }
  /** One window resized by its corner or a free edge, from where the arrangement was. */
  | { type: 'resizeTile'; from: Column[]; id: AppId; w: number; h: number }
  /** The end of such a resize. */
  | { type: 'settle' }
  /** Resize from the keyboard while Tidy is on. */
  | { type: 'grow'; id: AppId; w: number; h: number }

export function createState(
  bounds: Size,
  opened: { id: AppId; rect: Rect }[],
  tidy = false,
): DesktopState {
  const windows = opened.map((w, i) => ({
    id: w.id,
    rect: w.rect,
    origin: { rect: w.rect, bounds },
    // A page opens one window, which stays in the middle (wider than 900 px) until another opens.
    first: opened.length === 1 ? true : undefined,
    slid: 0,
    mode: 'normal' as const,
    minimized: false,
    // The last one listed is in front.
    z: i + 1,
  }))
  const state: DesktopState = {
    bounds,
    slide: slideFor(windows, bounds),
    windows,
    nextZ: windows.length + 1,
    openCount: 0,
    tidy,
    columns: [],
    shuffles: 0,
  }
  // The front window takes the first place, on the left.
  return tidy
    ? regroup(
        state,
        [...windows].reverse().map((w) => w.id),
      )
    : state
}

/** The window in front: the highest z that is not minimized. */
export function frontWindow(state: DesktopState): WindowState | undefined {
  return state.windows.filter((w) => !w.minimized).sort((a, b) => b.z - a.z)[0]
}

const update = (state: DesktopState, id: AppId, change: (w: WindowState) => WindowState) => ({
  ...state,
  windows: state.windows.map((w) => (w.id === id ? change(w) : w)),
})

/** Puts a window where the visitor asked. Only a resize changes the size it goes back to. */
const place = (
  win: WindowState,
  to: Rect,
  { bounds, slide }: Space,
  resized = false,
): WindowState => {
  const rect = clampRect(to, bounds)
  const full = resized ? rect : (win.placed?.full ?? win.rect)
  return {
    ...win,
    mode: 'normal',
    rect,
    slid: slide,
    placed: { bounds, full: { w: full.w, h: full.h } },
  }
}

const raise = (state: DesktopState, id: AppId): DesktopState => {
  const front = frontWindow(state)
  if (front?.id === id) return state
  return { ...update(state, id, (w) => ({ ...w, z: state.nextZ })), nextZ: state.nextZ + 1 }
}

/** Takes a window out of the arrangement into the dock. */
const tuck = (state: DesktopState, id: AppId, auto: boolean): DesktopState => ({
  ...update(state, id, (w) => ({
    ...w,
    minimized: true,
    auto,
    last: effectiveRect(w, state),
    mode: 'normal',
  })),
  columns: remove(state.columns, id, state.bounds),
})

/**
 * Gives an open window a place. With none left, the one used longest ago goes to
 * the dock and the new one takes its place.
 */
function admit(state: DesktopState, id: AppId): DesktopState {
  const item = { id, size: state.windows.find((w) => w.id === id)?.size }
  const next = insert(state.columns, item, state.bounds)
  if (next) return { ...state, columns: next }
  const placed = new Set(state.columns.flatMap((c) => c.items.map((i) => i.id)))
  const oldest = state.windows.filter((w) => placed.has(w.id)).sort((a, b) => a.z - b.z)[0]
  return {
    ...tuck(state, oldest.id, true),
    columns: replace(state.columns, oldest.id, item, state.bounds),
  }
}

/** Takes a resize, and remembers the sizes it gave. A shared column's width is all of theirs. */
const resized = (state: DesktopState, columns: Column[]): DesktopState => {
  const sizes = new Map(columns.flatMap((c) => c.items).map((it) => [it.id, it.size]))
  return {
    ...state,
    windows: state.windows.map((w) => (sizes.has(w.id) ? { ...w, size: sizes.get(w.id) } : w)),
    columns,
  }
}

/** Places these windows afresh, in this order. Those used longest ago wait in the dock. */
function regroup(state: DesktopState, ids: AppId[]): DesktopState {
  const cap = capacity(state.bounds)
  const byUse = state.windows.filter((w) => ids.includes(w.id)).sort((a, b) => b.z - a.z)
  const kept = new Set(byUse.slice(0, cap.cols * cap.rows).map((w) => w.id))
  const emptied: DesktopState = {
    ...state,
    columns: [],
    windows: state.windows.map((w) => {
      if (!ids.includes(w.id)) return w
      const stays = kept.has(w.id)
      return {
        ...w,
        minimized: !stays,
        auto: !stays,
        last: stays ? w.last : effectiveRect(w, state),
        mode: stays ? w.mode : 'normal',
      }
    }),
  }
  return ids.filter((id) => kept.has(id)).reduce(admit, emptied)
}

/** Left to right, then top to bottom: the order someone would read the windows in. */
function readingOrder(state: DesktopState): AppId[] {
  return (
    state.windows
      .filter((w) => !w.minimized)
      // By its place among the others: full screen says nothing about where that is.
      .map((w) => ({ id: w.id, at: effectiveRect({ ...w, mode: 'normal' }, state) }))
      .sort((a, b) => (Math.abs(a.at.x - b.at.x) > 60 ? a.at.x - b.at.x : a.at.y - b.at.y))
      .map((w) => w.id)
  )
}

function setTidy(state: DesktopState, tidy: boolean): DesktopState {
  if (tidy === state.tidy) return state
  const windows = state.windows.map((w) => ({
    ...w,
    mode: 'normal' as const,
    // Turning Tidy off brings back what it had sent to the dock.
    minimized: w.minimized && !(w.auto && !tidy),
    auto: tidy && w.auto,
    // One going to the dock leaves from where it floats now.
    last: undefined,
  }))
  const next = { ...state, windows, columns: [], shuffles: state.shuffles + 1 }
  if (!tidy) return { ...next, tidy }
  // Read where the windows float before the arrangement takes over.
  return regroup({ ...next, tidy }, readingOrder({ ...next, tidy: false }))
}

/**
 * Windows the visitor has not moved are placed from the browser alone, never from where the
 * last resize left them, so going back and forth cannot drift. The window the site opened by
 * itself stands in the middle, wider than 900 px, until another opens. Any other keeps the middle it opened at and the size its
 * browser gave it then, which on a large screen grows with the browser from its own size; one
 * opened at a smaller size, to fit a gap, keeps that size.
 */
function refit(state: DesktopState, to: Size): WindowState[] {
  return state.windows.map((w) => {
    if (w.placed) return w
    if (w.first) return { ...w, rect: startRect(w.id, to) }
    if (growth(w.origin.bounds) + growth(state.bounds) + growth(to) === 0) return w
    const { rect, bounds } = w.origin
    const now = rect.w === sizeOn(w.id, bounds).w ? sizeOn(w.id, to) : rect
    const middle = rect.x + rect.w / 2
    // A window opened low on a large screen moves up as far as its own height needs, not shrinks.
    const y = Math.min(rect.y, Math.max(room(to).h - now.h, 20))
    return { ...w, rect: { x: Math.round(middle - now.w / 2), y, w: now.w, h: now.h } }
  })
}

function setBounds(state: DesktopState, bounds: Size): DesktopState {
  // The places windows float at follow the browser under the arrangement too, as
  // if nothing it sent to the dock were there, so turning Tidy off finds them.
  const floating: DesktopState = {
    ...state,
    tidy: false,
    windows: refit(state, bounds).map((w) => (w.auto ? { ...w, minimized: false } : w)),
  }
  const next: DesktopState = {
    ...state,
    bounds,
    slide: nextSlide(floating, bounds),
    windows: floating.windows.map((w, i) => ({
      ...w,
      minimized: state.windows[i].minimized,
      apart: staysApart(floating.windows[i], floating),
    })),
  }
  if (!state.tidy || !needsRegroup(state.columns, state.bounds, bounds)) return next
  const places = (size: Size) => capacity(size).cols * capacity(size).rows
  // A smaller browser can regroup too, and nothing comes out of the dock for that.
  const waiting =
    places(bounds) > places(state.bounds)
      ? state.windows.filter((w) => w.auto).sort((a, b) => b.z - a.z)
      : []
  return regroup(next, [...readingOrder(state), ...waiting.map((w) => w.id)])
}

export function reducer(state: DesktopState, action: Action): DesktopState {
  switch (action.type) {
    case 'open': {
      const existing = state.windows.find((w) => w.id === action.id)
      if (!existing) {
        const win: WindowState = {
          id: action.id,
          rect: action.rect,
          origin: { rect: action.rect, bounds: state.bounds },
          slid: state.slide,
          mode: 'normal',
          minimized: false,
          z: state.nextZ,
        }
        const opened = {
          ...state,
          // Beside another window it stays where it stands, as any window does.
          windows: [
            ...state.windows.map((w) =>
              w.first
                ? { ...w, first: undefined, origin: { rect: w.rect, bounds: state.bounds } }
                : w,
            ),
            win,
          ],
          nextZ: state.nextZ + 1,
          openCount: state.openCount + 1,
        }
        return state.tidy ? { ...admit(opened, action.id), shuffles: state.shuffles + 1 } : opened
      }
      const restored = update(state, action.id, (w) => ({ ...w, minimized: false, auto: false }))
      const raised = existing.minimized
        ? {
            ...update(restored, action.id, (w) => ({ ...w, z: state.nextZ })),
            nextZ: state.nextZ + 1,
          }
        : raise(restored, action.id)
      const opened = { ...raised, openCount: state.openCount + 1 }
      return state.tidy && existing.minimized
        ? { ...admit(opened, action.id), shuffles: state.shuffles + 1 }
        : opened
    }
    case 'close':
      return {
        ...state,
        windows: state.windows.filter((w) => w.id !== action.id),
        columns: remove(state.columns, action.id, state.bounds),
        shuffles: state.shuffles + 1,
      }
    case 'focus':
      return raise(state, action.id)
    case 'minimize':
      return state.tidy
        ? { ...tuck(state, action.id, false), shuffles: state.shuffles + 1 }
        : update(state, action.id, (w) => ({ ...w, minimized: true }))
    case 'toggleMaximize':
      return update(state, action.id, (w) => ({
        ...w,
        mode: w.mode === 'full' ? 'normal' : 'full',
      }))
    case 'snap':
      // Halves would lie over the arranged windows.
      if (state.tidy && action.zone !== 'full') return state
      return update(state, action.id, (w) => ({ ...w, mode: action.zone }))
    case 'restore':
      return update(state, action.id, (w) => ({ ...w, mode: 'normal' }))
    case 'move':
      if (state.tidy) return state
      return update(state, action.id, (w) =>
        place(w, { ...normalRect(w, state), x: action.x, y: action.y }, state),
      )
    case 'resize':
      if (state.tidy) return state
      return update(state, action.id, (w) =>
        place(w, { ...effectiveRect(w, state), w: action.w, h: action.h }, state, true),
      )
    case 'restoreAt':
      if (state.tidy) return update(state, action.id, (w) => ({ ...w, mode: 'normal' }))
      return update(state, action.id, (w) =>
        w.mode === 'normal' ? w : place(w, restoredRect(w, action.px, action.py, state), state),
      )
    case 'setBounds':
      return setBounds(state, action.bounds)
    case 'setTidy':
      return setTidy(state, action.tidy)
    case 'swap':
      return {
        ...state,
        columns: swap(state.columns, action.id, action.with, state.bounds),
        shuffles: state.shuffles + 1,
      }
    case 'dragSeam':
      return { ...state, columns: dragSeam(action.from, action.seam, action.delta, state.bounds) }
    case 'grow':
      return resized(state, grow(state.columns, action.id, action.w, action.h, state.bounds))
    case 'resizeTile':
      return resized(state, resize(action.from, action.id, action.w, action.h, state.bounds))
    case 'settle':
      return { ...state, columns: settle(state.columns), shuffles: state.shuffles + 1 }
  }
}
