import { createContext, useContext } from 'react'
import type { AppId, DesktopState, SnapZone } from './windowManager'

export type DesktopApi = {
  state: DesktopState
  /** The app whose window is in front, if any. */
  frontId: AppId | undefined
  phone: boolean
  dark: boolean
  setDark: (dark: boolean) => void
  toggleTheme: () => void
  open: (id: AppId) => void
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
  /** Show a live site in the Browser window. This site gets the AlreadyHere alert instead. */
  openSite: (url: string) => void
  alreadyHere: boolean
  setAlreadyHere: (shown: boolean) => void
  browserUrl: string | null
  setBrowserUrl: (url: string | null) => void
  /** The zone a drag is about to snap to, so the desktop can draw it. */
  ghost: SnapZone | null
  setGhost: (zone: SnapZone | null) => void
}

export const Context = createContext<DesktopApi | null>(null)

/** Null outside a desktop, so shared components (project cards) still render alone. */
export const useOptionalDesktop = () => useContext(Context)

export function useDesktop(): DesktopApi {
  const value = useContext(Context)
  if (!value) throw new Error('useDesktop must be used inside <DesktopProvider>')
  return value
}
