import React, { useEffect, useRef } from 'react'
import { useDarkMode } from '../hooks/useDarkMode'
import { useDesktop } from '../desktop/desktopContext'
import AlreadyHere from '../desktop/AlreadyHere'
import { DesktopProvider } from '../desktop/DesktopProvider'
import Dock from '../desktop/Dock'
import { DesktopIcons } from '../desktop/Icons'
import MenuBar from '../desktop/MenuBar'
import Seams from '../desktop/Seams'
import { ICONS_RIGHT } from '../desktop/tiling'
import Wallpaper from '../desktop/Wallpaper'
import Window from '../desktop/Window'
import { type AppId, effectiveRect } from '../desktop/windowManager'
import PhoneShell from '../phone/PhoneShell'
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
    if (typeof matchMedia !== 'function') return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let frame = 0
    const onMove = (e: PointerEvent) => {
      const el = target.current
      if (!el || e.pointerType === 'touch') return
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

  const { ghost } = d
  // Arranged windows use the icons' space, and an icon showing through a gap
  // between two of them would look like part of one.
  const iconsCovered =
    d.state.tidy &&
    !d.peek &&
    d.state.windows.some((w) => !w.minimized && effectiveRect(w, d.state).x < ICONS_RIGHT)

  if (d.phone) return <PhoneShell contents={contents} />

  return (
    <div ref={root} className="jw-desktop">
      <MenuBar />
      <h1 className="jw-name">
        <span className="sr-only">Jackson Wearn</span>
      </h1>
      {/* Clicking bare desktop toggles show desktop. Keyboard users have the dock button. */}
      <div
        className="jw-workspace"
        data-icons-covered={iconsCovered || undefined}
        onClick={(e) => {
          if (e.target === e.currentTarget) d.togglePeek()
        }}
      >
        <Wallpaper />
        <DesktopIcons />
        {ghost && (
          <div
            className="jw-ghost"
            aria-hidden="true"
            style={{
              left: ghost.rect.x,
              top: ghost.rect.y,
              width: ghost.rect.w,
              height: ghost.rect.h,
            }}
          />
        )}
        {ghost?.label && (
          <div
            className="jw-drop-label"
            role="status"
            style={{ left: ghost.rect.x + ghost.rect.w / 2, top: ghost.rect.y + 14 }}
          >
            {ghost.label}
          </div>
        )}
        <Seams />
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
      <AlreadyHere />
    </DesktopProvider>
  )
}

export default Layout
