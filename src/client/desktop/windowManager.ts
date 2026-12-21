// The desktop's window state, kept as a pure reducer so dragging, snapping and
// restoring can be tested without a browser. Nothing here touches the DOM.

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
   * Where the window was put. What is drawn is normalRect: a browser too small
   * for this rectangle fits the window without forgetting it, so growing the
   * browser gives it back.
   */
  rect: Rect
  /** Set once the visitor has put it there, rather than the site. */
  placed?: {
    /** The space it was in at the time. */
    bounds: Size
    /** The size it was before a small browser took some, which a move does not give up. */
    full: Size
  }
  mode: Mode
  minimized: boolean
  z: number
}

export type DesktopState = {
  windows: WindowState[]
  /** The space windows live in: the viewport below the menu bar. */
  bounds: Size
  nextZ: number
  /** Bumps whenever something is opened, so the opened window can take focus. */
  openCount: number
}

/** Room left at the bottom so a maximized window never sits under the dock. */
export const DOCK_RESERVE = 74
export const MIN_SIZE: Size = { w: 300, h: 200 }
/** How close to an edge the pointer must be on release to snap. */
export const SNAP_EDGE = 10
/** The part of a window a drag must leave on screen, so it can always be grabbed. */
const KEEP_VISIBLE = 96
/** Space kept beside a window that the browser's edge has reached. */
const EDGE_GAP = 16
/** A window gives up size down to this before it moves, so neighbours stay side by side. */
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
  return [Math.min(Math.max(start, 0), limit - fitted), fitted]
}

/**
 * The rectangle of a window that is not snapped, wholly visible whatever the
 * browser's size.
 *
 * A window the visitor put somewhere stays exactly there, hanging off an edge if
 * that is how they left it, until the browser gets smaller than it was then.
 * From there it first comes wholly on screen at the size it has: shrinking it by
 * the part that hung over would squash a window there is room for. If it was
 * moved while a small browser had it narrowed, it widens only by as much as the
 * browser does, so it never jumps to full size on the first pixel.
 */
export function normalRect({ rect, placed }: WindowState, bounds: Size): Rect {
  const now = room(bounds)
  const then = placed && room(placed.bounds)
  const span = (start: number, size: number, axis: keyof Size) => {
    if (!then) return fitSpan(start, size, now[axis], SNUG[axis])
    const grown = now[axis] - then[axis]
    if (grown >= 0) return [start, Math.min(Math.max(placed.full[axis], size), size + grown)]
    const inside = Math.min(start, Math.max(then[axis] - size, 0))
    return fitSpan(inside, size, now[axis], SNUG[axis])
  }
  const [x, w] = span(rect.x, rect.w, 'w')
  const [y, h] = span(rect.y, rect.h, 'h')
  return { x, y, w, h }
}

/** What a window is actually drawn at, whatever its mode. */
export function effectiveRect(win: WindowState, bounds: Size): Rect {
  return win.mode === 'normal' ? normalRect(win, bounds) : zoneRect(win.mode, bounds)
}

/**
 * Where a snapped window goes when it is dragged away: its old size, with the
 * pointer at the same fraction along the title bar, so it comes away under the
 * cursor instead of jumping.
 */
export function restoredRect(win: WindowState, px: number, py: number, bounds: Size): Rect {
  const rect = normalRect(win, bounds)
  if (win.mode === 'normal') return rect
  const from = zoneRect(win.mode, bounds)
  const fraction = from.w > 0 ? (px - from.x) / from.w : 0.5
  return clampRect({ ...rect, x: px - rect.w * fraction, y: Math.max(py - 16, 0) }, bounds)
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

export function createState(bounds: Size, windows: { id: AppId; rect: Rect }[]): DesktopState {
  return {
    bounds,
    windows: windows.map((w, i) => ({
      id: w.id,
      rect: w.rect,
      mode: 'normal' as const,
      minimized: false,
      // The last one listed is in front.
      z: i + 1,
    })),
    nextZ: windows.length + 1,
    openCount: 0,
  }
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
const place = (win: WindowState, to: Rect, bounds: Size, resized = false): WindowState => {
  const rect = clampRect(to, bounds)
  const full = resized ? rect : (win.placed?.full ?? win.rect)
  return { ...win, mode: 'normal', rect, placed: { bounds, full: { w: full.w, h: full.h } } }
}

const raise = (state: DesktopState, id: AppId): DesktopState => {
  const front = frontWindow(state)
  if (front?.id === id) return state
  return { ...update(state, id, (w) => ({ ...w, z: state.nextZ })), nextZ: state.nextZ + 1 }
}

export function reducer(state: DesktopState, action: Action): DesktopState {
  switch (action.type) {
    case 'open': {
      const existing = state.windows.find((w) => w.id === action.id)
      if (!existing) {
        const win: WindowState = {
          id: action.id,
          rect: action.rect,
          mode: 'normal',
          minimized: false,
          z: state.nextZ,
        }
        return {
          ...state,
          windows: [...state.windows, win],
          nextZ: state.nextZ + 1,
          openCount: state.openCount + 1,
        }
      }
      const restored = update(state, action.id, (w) => ({ ...w, minimized: false }))
      const raised = existing.minimized
        ? {
            ...update(restored, action.id, (w) => ({ ...w, z: state.nextZ })),
            nextZ: state.nextZ + 1,
          }
        : raise(restored, action.id)
      return { ...raised, openCount: state.openCount + 1 }
    }
    case 'close':
      return { ...state, windows: state.windows.filter((w) => w.id !== action.id) }
    case 'focus':
      return raise(state, action.id)
    case 'minimize':
      return update(state, action.id, (w) => ({ ...w, minimized: true }))
    case 'toggleMaximize':
      return update(state, action.id, (w) => ({
        ...w,
        mode: w.mode === 'full' ? 'normal' : 'full',
      }))
    case 'snap':
      return update(state, action.id, (w) => ({ ...w, mode: action.zone }))
    case 'restore':
      return update(state, action.id, (w) => ({ ...w, mode: 'normal' }))
    case 'move':
      return update(state, action.id, (w) =>
        place(w, { ...normalRect(w, state.bounds), x: action.x, y: action.y }, state.bounds),
      )
    case 'resize':
      return update(state, action.id, (w) =>
        place(
          w,
          { ...effectiveRect(w, state.bounds), w: action.w, h: action.h },
          state.bounds,
          true,
        ),
      )
    case 'restoreAt':
      return update(state, action.id, (w) =>
        w.mode === 'normal'
          ? w
          : place(w, restoredRect(w, action.px, action.py, state.bounds), state.bounds),
      )
    case 'setBounds':
      return { ...state, bounds: action.bounds }
  }
}
