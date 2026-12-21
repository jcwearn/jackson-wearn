import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import App from './App'

const Path: React.FC = () => <output aria-label="path">{useLocation().pathname}</output>

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
      <Path />
    </MemoryRouter>,
  )

const windowNamed = (name: string) => screen.queryByRole('region', { name })
const path = () => screen.getByLabelText('path').textContent
const menu = () => within(screen.getByRole('navigation', { name: 'Main' }))

describe('routing', () => {
  it('opens About and Selected work at /', () => {
    renderAt('/')

    expect(windowNamed('About')).toBeInTheDocument()
    const work = within(windowNamed('Projects')!)
    expect(work.getByRole('button', { name: /^Selected work/, current: true })).toBeInTheDocument()
    expect(screen.getByText(/I build and run backends/i)).toBeInTheDocument()
  })

  it('opens only the Projects window at /portfolio', () => {
    renderAt('/portfolio')

    expect(windowNamed('Projects')).toBeInTheDocument()
    expect(windowNamed('About')).not.toBeInTheDocument()
    expect(screen.queryByText(/I build and run backends/i)).not.toBeInTheDocument()
  })

  it('opens only the Resume window at /resume', () => {
    renderAt('/resume')

    expect(windowNamed('Resume')).toBeInTheDocument()
    expect(windowNamed('Projects')).not.toBeInTheDocument()
  })

  it('opens a not-found window for an unknown path', () => {
    renderAt('/no-such-page')

    expect(screen.getByRole('heading', { name: /page not found/i })).toBeInTheDocument()
  })

  // Every route is the same desktop; a mistake in the layout would drop the
  // menu bar or the dock from some of them.
  it('keeps the shared chrome on every route', () => {
    for (const p of ['/', '/portfolio', '/resume', '/nope']) {
      const { unmount } = renderAt(p)
      expect(screen.getByRole('heading', { name: 'Jackson Wearn', level: 1 })).toBeInTheDocument()
      expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
      expect(screen.getByRole('contentinfo')).toBeInTheDocument()
      unmount()
    }
  })

  it('opens a window, and pushes its route, from the dock', () => {
    renderAt('/')

    fireEvent.click(within(screen.getByRole('contentinfo')).getByRole('button', { name: 'Resume' }))

    expect(windowNamed('Resume')).toBeInTheDocument()
    expect(path()).toBe('/resume')
  })

  // A window Tidy sends to the dock to make room is not a page the visitor left.
  it('keeps the address of the front window when Tidy sends one to the dock', () => {
    vi.stubGlobal('innerWidth', 919)
    vi.stubGlobal('innerHeight', 500)
    renderAt('/resume')
    const menubar = () => menu().getByRole('button', { name: 'Terminal' })

    // One row of two fits, so the third window sends Resume away.
    fireEvent.click(menubar())
    fireEvent.click(menu().getByRole('button', { name: 'Contact' }))

    expect(windowNamed('Resume')).not.toBeInTheDocument()
    expect(windowNamed('Contact')).toBeInTheDocument()
    expect(path()).toBe('/resume')
    vi.unstubAllGlobals()
  })

  it('leaves the address alone when a window has no page of its own', () => {
    renderAt('/resume')

    fireEvent.click(menu().getByRole('button', { name: 'Terminal' }))

    expect(windowNamed('Terminal')).toBeInTheDocument()
    expect(path()).toBe('/resume')
  })
})

describe('nav', () => {
  it('links to the three pages', () => {
    renderAt('/')

    const nav = screen.getByRole('navigation', { name: 'Main' })
    const hrefs = [...nav.querySelectorAll('a')].map((a) => a.getAttribute('href'))
    expect(hrefs).toEqual(['/', '/portfolio', '/resume'])
  })

  it('marks the page of the front window, and only that one', () => {
    renderAt('/portfolio')

    const nav = screen.getByRole('navigation', { name: 'Main' })
    const current = [...nav.querySelectorAll('a[aria-current="page"]')].map((a) => a.textContent)
    expect(current).toEqual(['Projects'])
  })

  // The route is the front window's, not the URL's: a window with no page of
  // its own leaves the URL alone, but should not leave a stale link marked.
  it('marks no page while a window without one is in front', () => {
    renderAt('/portfolio')

    fireEvent.click(menu().getByRole('button', { name: 'Terminal' }))

    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(nav.querySelectorAll('[aria-current]')).toHaveLength(0)
  })

  it('does not mark About as current on other pages', () => {
    renderAt('/resume')

    expect(screen.getByRole('link', { name: 'About' })).not.toHaveAttribute('aria-current')
  })

  it('fronts a window and moves the mark when its menu link is pressed', () => {
    renderAt('/')

    fireEvent.click(screen.getByRole('link', { name: 'Resume' }))

    expect(screen.getByRole('link', { name: 'Resume' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'About' })).not.toHaveAttribute('aria-current')
    expect(path()).toBe('/resume')
  })

  it('opens Contact and Terminal from the menu bar', () => {
    renderAt('/')

    fireEvent.click(menu().getByRole('button', { name: 'Contact' }))
    fireEvent.click(menu().getByRole('button', { name: 'Terminal' }))

    expect(windowNamed('Contact')).toBeInTheDocument()
    expect(windowNamed('Terminal')).toBeInTheDocument()
  })
})
