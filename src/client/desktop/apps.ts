import type { AppId, Rect, Size } from './windowManager'

export type App = {
  id: AppId
  title: string
  /** The URL that shows this window. Only the three real pages have one. */
  route?: string
  size: Size
  /** The most its content can use, on a screen larger than a laptop's. */
  large?: Size
}

export const apps: Record<AppId, App> = {
  about: {
    id: 'about',
    title: 'About',
    route: '/',
    size: { w: 430, h: 640 },
    large: { w: 560, h: 640 },
  },
  work: {
    id: 'work',
    title: 'Selected work',
    size: { w: 600, h: 660 },
    large: { w: 800, h: 1100 },
  },
  projects: {
    id: 'projects',
    title: 'Projects',
    route: '/portfolio',
    size: { w: 720, h: 560 },
    large: { w: 960, h: 700 },
  },
  resume: {
    id: 'resume',
    title: 'Resume',
    route: '/resume',
    size: { w: 640, h: 560 },
    large: { w: 800, h: 1100 },
  },
  contact: { id: 'contact', title: 'Contact', size: { w: 640, h: 560 }, large: { w: 820, h: 680 } },
  terminal: {
    id: 'terminal',
    title: 'Terminal',
    size: { w: 560, h: 380 },
    large: { w: 720, h: 480 },
  },
  browser: {
    id: 'browser',
    title: 'Browser',
    size: { w: 800, h: 560 },
    large: { w: 1200, h: 900 },
  },
  games: { id: 'games', title: 'Games', size: { w: 840, h: 630 }, large: { w: 1100, h: 740 } },
  trash: { id: 'trash', title: 'Trash', size: { w: 360, h: 240 } },
  notfound: { id: 'notfound', title: 'Page not found', size: { w: 460, h: 220 } },
}

export const appList = Object.values(apps)

/** Up to this browser width, a full-width one on a laptop, the desktop keeps its laptop layout. */
const LAPTOP = 1728
/** From this browser width on, a window may be as large as its content can use. */
const LARGE = 2060
/** From here the third window has room beside the desktop icons at its own size. */
const THREE_FROM = 1920

/** How far between a laptop (0) and a large screen (1) this browser is. */
export const growth = (bounds: Size) =>
  Math.min(Math.max((bounds.w - LAPTOP) / (LARGE - LAPTOP), 0), 1)

const mix = (a: number, b: number, t: number) => Math.round(a + (b - a) * t)

/** The size a window would like in this browser: its own on a laptop, more on a larger screen. */
export function sizeOn(id: AppId, bounds: Size): Size {
  const { size, large = size } = apps[id]
  const t = growth(bounds)
  return { w: mix(size.w, large.w, t), h: mix(size.h, large.h, t) }
}

const byRoute = new Map(appList.filter((a) => a.route).map((a) => [a.route, a.id]))

/** The window a URL shows; anything unknown is the not-found window. */
export function appForPath(pathname: string): AppId {
  const clean = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  return byRoute.get(clean) ?? 'notfound'
}

/** Windows the site opens on first load, in stacking order (last is in front). */
export function startupApps(path: string, bounds: Size): AppId[] {
  const id = appForPath(path)
  if (id !== 'about') return [id]
  return bounds.w >= THREE_FROM ? ['resume', 'work', 'about'] : ['work', 'about']
}

/**
 * Where a newly opened window floats on a laptop: cascaded, and clear of the icon columns.
 * It is the app's full size even in a browser too small for that. normalRect
 * fits it, and gives it the rest once the browser grows.
 */
export function placeWindow(id: AppId, bounds: Size, openCount: number): Rect {
  const { size } = apps[id]
  const left = bounds.w > 900 ? 250 : 24
  const step = (openCount % 6) * 28
  return { ...size, x: Math.min(left + step, Math.max(bounds.w - size.w - 16, 16)), y: 20 + step }
}

/** About and Selected work sit side by side on a laptop's first load. */
export function startupRect(id: AppId, index: number, bounds: Size): Rect {
  const base = placeWindow(id, bounds, 0)
  if (bounds.w <= 900) return { ...base, x: base.x + index * 28, y: base.y + index * 28 }
  return id === 'work' ? { ...base, x: 250 + 430 + 20 } : base
}

export type Shortcut = { id: string; label: string; url: string }

/**
 * The Browser window's bookmarks. None of them has a desktop icon: games launch from Games.
 *
 * World Clock's frame-ancestors policy (set in its own repo) names
 * jacksonwearn.com, www and the workers.dev previews, so on localhost its frame
 * stays empty.
 */
export const siteShortcuts: Shortcut[] = [
  { id: 'wedding', label: 'Wedding site', url: 'https://anupamaandjackson.com' },
  { id: 'borderline', label: 'Borderline', url: 'https://borderline.golf' },
  { id: 'hivemind', label: 'Hivemind', url: 'https://hivemind.jacksonwearn.com' },
  { id: 'slug-zone', label: 'Slug Zone', url: 'https://slug-zone.pages.dev/' },
  { id: 'clock', label: 'World Clock', url: 'https://clock.jacksonwearn.com' },
]

const OWN_HOSTS = new Set(['jacksonwearn.com', 'www.jacksonwearn.com'])

/** Whether a link leads back to this site, which gets an alert rather than a Browser window. */
export const isThisSite = (url: string) => OWN_HOSTS.has(new URL(url).hostname)
