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
import { apps, appForPath, growth, isThisSite, placeWindow } from './apps'
import { type DesktopApi, type Ghost, Context, type HeldPitch } from './desktopContext'
import {
  type AppId,
  type Size,
  createState,
  frontWindow,
  openRect,
  reducer,
  startRect,
} from './windowManager'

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
    const id = appForPath(location.pathname)
    return createState(bounds, [{ id, rect: startRect(id, bounds) }], tidy && !phone)
  })
  const [browserUrl, setBrowserUrl] = useState<string | null>(null)
  const [alreadyHere, setAlreadyHere] = useState(false)
  const [pitch, setPitch] = useState<HeldPitch | null>(null)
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

  const open = useCallback((id: AppId) => {
    pushNext.current = true
    setPeek(false)
    const current = stateRef.current
    const { bounds, windows, slide } = current
    const rect =
      growth(bounds) > 0
        ? openRect(id, windows, { bounds, slide })
        : placeWindow(id, bounds, current.openCount)
    dispatch({ type: 'open', id, rect })
  }, [])

  // An effect event reads the latest path and navigate without re-running the
  // effects below when they change. That matters: a back-button press changes
  // the path, and re-running the front-window effect then would push the old
  // front window's route straight back.
  // React Router hands a navigation to React inside a transition, so
  // location.pathname lags behind a navigate() made a moment ago. A press that
  // focuses a window and then closes it can land in that gap. So the URL is
  // compared against the last path asked for, not the lagging location, and a
  // location that arrives after being superseded is not followed.
  const intent = useRef<string | null>(null)
  const pending = useRef<string[]>([])
  useEffect(() => {
    const reset = () => {
      intent.current = null
      pending.current = []
    }
    window.addEventListener('popstate', reset)
    return () => window.removeEventListener('popstate', reset)
  }, [])

  const syncUrl = useEffectEvent((id: AppId | undefined) => {
    const route = id ? apps[id].route : undefined
    const current = intent.current ?? location.pathname.replace(/(?<=.)\/+$/, '')
    if (route && route !== current) {
      intent.current = route
      pending.current.push(route)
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
    const at = pending.current.indexOf(location.pathname)
    if (at >= 0) {
      pending.current.splice(0, at + 1)
      if (pending.current.length > 0) return
      intent.current = null
    } else {
      pending.current = []
      intent.current = null
    }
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
      pitch,
      setPitch,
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
      alreadyHere,
      pitch,
      browserUrl,
      ghost,
      peek,
      tidy,
    ],
  )

  return <Context.Provider value={api}>{children}</Context.Provider>
}
