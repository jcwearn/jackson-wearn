import React, { useEffect, useRef } from 'react'
import { useDarkMode } from '../hooks/useDarkMode'
import { useDesktop } from '../desktop/desktopContext'
import { DesktopProvider } from '../desktop/DesktopProvider'
import Dock from '../desktop/Dock'
import { DesktopIcons } from '../desktop/Icons'
import MenuBar from '../desktop/MenuBar'
import Wallpaper from '../desktop/Wallpaper'
import Window from '../desktop/Window'
import { type AppId, zoneRect } from '../desktop/windowManager'
import Portfolio from '../pages/Portfolio'
import Resume from '../pages/Resume'
import NotFound from '../pages/NotFound'
import ContactForm from './ContactForm'
import AboutWindow from '../windows/AboutWindow'
import GamesWindow from '../windows/GamesWindow'
import BrowserWindow from '../windows/BrowserWindow'
import TerminalWindow from '../windows/TerminalWindow'
import TrashWindow from '../windows/TrashWindow'
import WorkWindow from '../windows/WorkWindow'

const contents: Record<AppId, React.ReactNode> = {
  about: <AboutWindow />,
  work: <WorkWindow />,
  projects: <Portfolio />,
  resume: <Resume />,
  contact: <ContactForm />,
  terminal: <TerminalWindow />,
  browser: <BrowserWindow />,
  games: <GamesWindow />,
  trash: <TrashWindow />,
  notfound: <NotFound />,
}

/** Moves the wallpaper layers a little with the pointer. Off for reduced motion and touch. */
function usePointerParallax(target: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = target.current
    if (!el || typeof matchMedia !== 'function') return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let frame = 0
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        el.style.setProperty('--px', ((e.clientX / window.innerWidth - 0.5) * 2).toFixed(3))
        el.style.setProperty('--py', ((e.clientY / window.innerHeight - 0.5) * 2).toFixed(3))
      })
    }
    window.addEventListener('pointermove', onMove)
    return () => {
      window.removeEventListener('pointermove', onMove)
      cancelAnimationFrame(frame)
    }
  }, [target])
}

const Workspace: React.FC = () => {
  const d = useDesktop()
  const root = useRef<HTMLDivElement>(null)
  usePointerParallax(root)

  const front = d.phone ? d.state.windows.find((w) => w.id === d.frontId) : undefined
  const ghost = d.ghost && zoneRect(d.ghost, d.state.bounds)

  return (
    <div ref={root} className="jw-desktop" data-phone={d.phone || undefined}>
      <MenuBar />
      <h1 className="jw-name">
        <span className="sr-only">Jackson Wearn</span>
      </h1>
      {/* Clicking bare desktop toggles show desktop. Keyboard users have the dock button. */}
      <div
        className="jw-workspace"
        data-home={d.phone && !front ? '' : undefined}
        onClick={(e) => {
          if (e.target === e.currentTarget && !d.phone) d.togglePeek()
        }}
      >
        <Wallpaper />
        <DesktopIcons />
        {ghost && (
          <div
            className="jw-ghost"
            aria-hidden="true"
            style={{ left: ghost.x, top: ghost.y, width: ghost.w, height: ghost.h }}
          />
        )}
        {d.state.windows.map((w) => (
          <Window key={w.id} id={w.id}>
            {contents[w.id]}
          </Window>
        ))}
      </div>
      <Dock />
    </div>
  )
}

/**
 * The page chrome for every route: the desktop itself. Routes decide which
 * window is in front, not which page renders.
 *
 * This is the single caller of useDarkMode -- see the note on the hook for
 * why that matters.
 */
const Layout: React.FC = () => {
  const { dark, setDark, toggle } = useDarkMode()

  return (
    <DesktopProvider dark={dark} setDark={setDark} toggleTheme={toggle}>
      <Workspace />
    </DesktopProvider>
  )
}

export default Layout
