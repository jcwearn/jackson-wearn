import { createContext, useContext } from 'react'
import type { Column, Seam } from './tiling'
import type { AppId, DesktopState, Rect, SnapZone } from './windowManager'

/** Where a dragged window is about to go, and in words when it is not plain. */
export type Ghost = { rect: Rect; label?: string }

export type DesktopApi = {
  state: DesktopState
  /** The app whose window is in front, if any. */
  frontId: AppId | undefined
  phone: boolean
  dark: boolean
  setDark: (dark: boolean) => void
  toggleTheme: () => void
  open: (id: AppId) => void
  /**
   * What choosing an app by name or icon does: `open`, except that Projects also goes back to
   * every project. The dock uses `open`, so switching windows keeps the place you were in.
   */
  launch: (id: AppId) => void
  /** Where the Projects window has been asked to go, until it has gone there. */
  projectsAsk: { place: 'root' | 'featured' } | null
  projectsAsked: () => void
  close: (id: AppId) => void
  focus: (id: AppId) => void
  minimize: (id: AppId) => void
  toggleMaximize: (id: AppId) => void
  snap: (id: AppId, zone: SnapZone) => void
  restore: (id: AppId) => void
  move: (id: AppId, x: number, y: number) => void
  resize: (id: AppId, w: number, h: number) => void
  restoreAt: (id: AppId, px: number, py: number) => void
  /** True while show desktop has every window off screen. */
  peek: boolean
  togglePeek: () => void
  /** The visitor's Tidy setting. `state.tidy` is whether windows are arranged now. */
  tidy: boolean
  toggleTidy: () => void
  swap: (id: AppId, other: AppId) => void
  dragSeam: (from: Column[], seam: Seam, delta: number) => void
  grow: (id: AppId, w: number, h: number) => void
  resizeTile: (from: Column[], id: AppId, w: number, h: number) => void
  settle: () => void
  /** Show a live site in the Browser window. This site gets the AlreadyHere alert instead. */
  openSite: (url: string) => void
  alreadyHere: boolean
  setAlreadyHere: (shown: boolean) => void
  browserUrl: string | null
  setBrowserUrl: (url: string | null) => void
  /** What a drag is about to do, so the desktop can draw it. */
  ghost: Ghost | null
  setGhost: (ghost: Ghost | null) => void
}

export const Context = createContext<DesktopApi | null>(null)

/** Null outside a desktop, so shared components (project cards) still render alone. */
export const useOptionalDesktop = () => useContext(Context)

export function useDesktop(): DesktopApi {
  const value = useContext(Context)
  if (!value) throw new Error('useDesktop must be used inside <DesktopProvider>')
  return value
}
