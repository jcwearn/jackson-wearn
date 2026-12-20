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
  /** Where the window sits while mode is normal; also what a snap restores to. */
  rect: Rect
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
export const DOCK_RESERVE = 84
export const MIN_SIZE: Size = { w: 300, h: 200 }
/** How close to an edge the pointer must be on release to snap. */
export const SNAP_EDGE = 10
/** The part of a window that must stay on screen, so it can always be grabbed. */
const KEEP_VISIBLE = 96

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

/** What a window is actually drawn at, whatever its mode. */
export function effectiveRect(win: WindowState, bounds: Size): Rect {
  return win.mode === 'normal' ? win.rect : zoneRect(win.mode, bounds)
}

/**
 * Where a snapped window goes when it is dragged away: its old size, with the
 * pointer at the same fraction along the title bar, so it comes away under the
 * cursor instead of jumping.
 */
export function restoredRect(win: WindowState, px: number, py: number, bounds: Size): Rect {
  if (win.mode === 'normal') return win.rect
  const from = zoneRect(win.mode, bounds)
  const fraction = from.w > 0 ? (px - from.x) / from.w : 0.5
  return clampRect({ ...win.rect, x: px - win.rect.w * fraction, y: Math.max(py - 16, 0) }, bounds)
}

export type Action =
  | { type: 'open'; id: AppId; rect: Rect }
  | { type: 'close'; id: AppId }
  | { type: 'focus'; id: AppId }
  | { type: 'minimize'; id: AppId }
  | { type: 'toggleMaximize'; id: AppId }
  | { type: 'snap'; id: AppId; zone: SnapZone }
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
      rect: clampRect(w.rect, bounds),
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
          rect: clampRect(action.rect, state.bounds),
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
    case 'move':
      return update(state, action.id, (w) => ({
        ...w,
        mode: 'normal',
        rect: clampRect({ ...w.rect, x: action.x, y: action.y }, state.bounds),
      }))
    case 'resize':
      return update(state, action.id, (w) => ({
        ...w,
        mode: 'normal',
        rect: clampRect(
          { ...effectiveRect(w, state.bounds), w: action.w, h: action.h },
          state.bounds,
        ),
      }))
    case 'restoreAt':
      return update(state, action.id, (w) =>
        w.mode === 'normal'
          ? w
          : { ...w, mode: 'normal', rect: restoredRect(w, action.px, action.py, state.bounds) },
      )
    case 'setBounds':
      return {
        ...state,
        bounds: action.bounds,
        windows: state.windows.map((w) => ({ ...w, rect: clampRect(w.rect, action.bounds) })),
      }
  }
}
