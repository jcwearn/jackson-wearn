import React, {
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react'
import { useLocation, useNavigate } from 'react-router'
import {
  apps,
  appForPath,
  isThisSite,
  placeWindow,
  startupApps,
  startupRect,
  windowFor,
} from './apps'
import { type DesktopApi, type Ghost, Context } from './desktopContext'
import { type AppId, type Size, createState, frontWindow, reducer } from './windowManager'

const MENU_BAR_HEIGHT = 32
/** Holds "off" for a visitor who turned Tidy off. */
const TIDY_KEY = 'tidy'
/** Below this width, or wherever touch is the main input, the site is the mobile version. */
const PHONE_MAX_WIDTH = 639

const measure = (): Size => ({
  w: window.innerWidth,
  h: Math.max(window.innerHeight - MENU_BAR_HEIGHT, 0),
})

// The pointer query is what catches a tablet: it can be as wide as a laptop, and
// an iPad says it is a Mac in its user agent. A touchscreen laptop answers fine.
const isPhone = () =>
  window.innerWidth <= PHONE_MAX_WIDTH ||
  (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches)

export const DesktopProvider: React.FC<{
  dark: boolean
  setDark: (dark: boolean) => void
  toggleTheme: () => void
  children: React.ReactNode
}> = ({ dark, setDark, toggleTheme, children }) => {
  const location = useLocation()
  const navigate = useNavigate()

  const [phone, setPhone] = useState(isPhone)
  const [tidy, setTidy] = useState(() => localStorage.getItem(TIDY_KEY) !== 'off')

  const [state, dispatch] = useReducer(reducer, undefined, () => {
    const bounds = measure()
    const ids = startupApps(location.pathname)
    return createState(
      bounds,
      // Projects standing in for Selected work arrives at its size, which leaves the icons clear.
      ids.map((id, i) => ({
        id: windowFor(id),
        rect: startupRect(id, i, bounds),
        size: id === 'work' ? apps.work.size : undefined,
      })),
      tidy && !phone,
    )
  })
  const [projectsAsk, setProjectsAsk] = useState<DesktopApi['projectsAsk']>(() =>
    startupApps(location.pathname).includes('work') ? { place: 'featured' } : null,
  )
  const projectsAsked = useCallback(() => setProjectsAsk(null), [])
  const [browserUrl, setBrowserUrl] = useState<string | null>(null)
  const [alreadyHere, setAlreadyHere] = useState(false)
  const [ghost, setGhost] = useState<Ghost | null>(null)
  // Show desktop: every window slides off screen until the next click.
  const [peek, setPeek] = useState(false)

  const stateRef = useRef(state)
  useEffect(() => {
    stateRef.current = state
  })

  useEffect(() => {
    const onResize = () => {
      dispatch({ type: 'setBounds', bounds: measure() })
      setPhone(isPhone())
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  // The phone version has one app at a time, so nothing there is arranged.
  useEffect(() => {
    dispatch({ type: 'setTidy', tidy: tidy && !phone })
  }, [tidy, phone])

  const front = frontWindow(state)
  const frontId = front?.id

  // Only opening a window adds a history entry; clicking between windows that
  // are already open rewrites the current one, so Back is not buried in clicks.
  const pushNext = useRef(false)

  const open = useCallback((asked: AppId) => {
    const id = windowFor(asked)
    if (asked === 'work') setProjectsAsk({ place: 'featured' })
    pushNext.current = true
    setPeek(false)
    const current = stateRef.current
    dispatch({ type: 'open', id, rect: placeWindow(id, current.bounds, current.openCount) })
  }, [])

  // An effect event reads the latest path and navigate without re-running the
  // effects below when they change. That matters: a back-button press changes
  // the path, and re-running the front-window effect then would push the old
  // front window's route straight back.
  const syncUrl = useEffectEvent((id: AppId | undefined) => {
    const route = id ? apps[id].route : undefined
    if (route && route !== location.pathname.replace(/(?<=.)\/+$/, '')) {
      navigate(route, { replace: !pushNext.current })
    }
    pushNext.current = false
  })

  // The URL follows the front window, but only for windows that have a page.
  // Terminal and Contact leave the address alone.
  useEffect(() => {
    syncUrl(frontId)
  }, [frontId])

  // After syncUrl, so an open() that did not change the front window cannot
  // leave the flag set for an unrelated click later.
  useEffect(() => {
    pushNext.current = false
  })

  // The other direction: a path that changes under us (back, forward, a typed
  // link) brings its window to the front.
  const followPath = useEffectEvent((pathname: string) => {
    const id = appForPath(pathname)
    if (frontWindow(stateRef.current)?.id !== id) open(id)
  })
  const lastPath = useRef(location.pathname)
  useEffect(() => {
    if (lastPath.current === location.pathname) return
    lastPath.current = location.pathname
    followPath(location.pathname)
  }, [location.pathname])

  const openSite = useCallback(
    (url: string) => {
      if (isThisSite(url)) {
        setAlreadyHere(true)
        return
      }
      setBrowserUrl(url)
      open('browser')
    },
    [open],
  )

  const api = useMemo<DesktopApi>(
    () => ({
      state,
      frontId,
      phone,
      dark,
      setDark,
      toggleTheme,
      open,
      launch: (id) => {
        if (id === 'projects') setProjectsAsk({ place: 'root' })
        open(id)
      },
      projectsAsk,
      projectsAsked,
      close: (id) => {
        setPeek(false)
        dispatch({ type: 'close', id })
      },
      focus: (id) => {
        setPeek(false)
        dispatch({ type: 'focus', id })
      },
      minimize: (id) => {
        setPeek(false)
        dispatch({ type: 'minimize', id })
      },
      peek,
      togglePeek: () => setPeek((on) => !on),
      tidy,
      toggleTidy: () => {
        setPeek(false)
        localStorage.setItem(TIDY_KEY, tidy ? 'off' : 'on')
        setTidy(!tidy)
      },
      swap: (id, other) => dispatch({ type: 'swap', id, with: other }),
      dragSeam: (from, seam, delta) => dispatch({ type: 'dragSeam', from, seam, delta }),
      grow: (id, w, h) => dispatch({ type: 'grow', id, w, h }),
      resizeTile: (from, id, w, h) => dispatch({ type: 'resizeTile', from, id, w, h }),
      settle: () => dispatch({ type: 'settle' }),
      toggleMaximize: (id) => dispatch({ type: 'toggleMaximize', id }),
      snap: (id, zone) => dispatch({ type: 'snap', id, zone }),
      restore: (id) => dispatch({ type: 'restore', id }),
      move: (id, x, y) => dispatch({ type: 'move', id, x, y }),
      resize: (id, w, h) => dispatch({ type: 'resize', id, w, h }),
      restoreAt: (id, px, py) => dispatch({ type: 'restoreAt', id, px, py }),
      openSite,
      alreadyHere,
      setAlreadyHere,
      browserUrl,
      setBrowserUrl,
      ghost,
      setGhost,
    }),
    [
      state,
      frontId,
      phone,
      dark,
      setDark,
      toggleTheme,
      open,
      openSite,
      projectsAsk,
      projectsAsked,
      alreadyHere,
      browserUrl,
      ghost,
      peek,
      tidy,
    ],
  )

  return <Context.Provider value={api}>{children}</Context.Provider>
}
