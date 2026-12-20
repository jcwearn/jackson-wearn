import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { projects } from '../content/projects'

afterEach(() => vi.unstubAllGlobals())

const renderAt = (path = '/') =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )

// By title rather than by role: a minimized window is hidden from the
// accessibility tree, which is the thing under test.
const wins = () => [...document.querySelectorAll<HTMLElement>('section[data-window]')]
const findWin = (name: string) =>
  wins().find((w) => w.querySelector('h2')?.textContent === name) ?? null
const win = (name: string) => {
  const found = findWin(name)
  if (!found) throw new Error(`no window titled ${name}`)
  return found
}
const titlebar = (name: string) => win(name).querySelector<HTMLElement>('.jw-titlebar')!
const dock = () => within(screen.getByRole('contentinfo'))

describe('window controls', () => {
  it('minimizes to the dock and restores from it', () => {
    renderAt('/')

    fireEvent.click(screen.getByRole('button', { name: 'Minimize About' }))
    expect(win('About')).toHaveAttribute('hidden')
    // A minimized app is still running in the dock, but no longer pressed.
    expect(dock().getByRole('button', { name: 'About' })).toHaveAttribute('aria-pressed', 'false')

    fireEvent.click(dock().getByRole('button', { name: 'About' }))
    expect(win('About')).not.toHaveAttribute('hidden')
    expect(dock().getByRole('button', { name: 'About' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('minimizes the front window when its dock icon is pressed', () => {
    renderAt('/')

    fireEvent.click(dock().getByRole('button', { name: 'About' }))

    expect(win('About')).toHaveAttribute('hidden')
  })

  it('closes a window', () => {
    renderAt('/')

    fireEvent.click(screen.getByRole('button', { name: 'Close About' }))

    expect(findWin('About')).toBeNull()
  })

  it('maximizes from the green button and restores from it', () => {
    renderAt('/')

    fireEvent.click(screen.getByRole('button', { name: 'Maximize About' }))
    expect(win('About')).toHaveAttribute('data-mode', 'full')

    fireEvent.click(screen.getByRole('button', { name: 'Restore About' }))
    expect(win('About')).toHaveAttribute('data-mode', 'normal')
  })

  it('maximizes on a double-click of the title bar', () => {
    renderAt('/')

    fireEvent.doubleClick(titlebar('About'))

    expect(win('About')).toHaveAttribute('data-mode', 'full')
  })

  it('brings a window to the front when it is pressed', () => {
    renderAt('/')
    expect(win('About')).toHaveAttribute('data-front')

    fireEvent.pointerDown(win('Selected work'))

    expect(win('Selected work')).toHaveAttribute('data-front')
    expect(win('About')).not.toHaveAttribute('data-front')
  })
})

describe('keyboard', () => {
  const press = (name: string, init: KeyboardEventInit) => {
    const bar = titlebar(name)
    bar.focus()
    fireEvent.keyDown(bar, init)
  }

  it('is reachable: the title bar takes focus and says how to use it', () => {
    renderAt('/')

    const bar = titlebar('About')
    expect(bar).toHaveAttribute('tabindex', '0')
    expect(bar).toHaveAccessibleDescription(/arrow keys move the window/i)
  })

  it('snaps with Alt and the arrow keys', () => {
    renderAt('/')

    press('About', { key: 'ArrowLeft', altKey: true })
    expect(win('About')).toHaveAttribute('data-mode', 'left')
    press('About', { key: 'ArrowRight', altKey: true })
    expect(win('About')).toHaveAttribute('data-mode', 'right')
    press('About', { key: 'ArrowUp', altKey: true })
    expect(win('About')).toHaveAttribute('data-mode', 'full')
    press('About', { key: 'ArrowDown', altKey: true })
    expect(win('About')).toHaveAttribute('data-mode', 'normal')
  })

  it('moves and resizes with the arrow keys', () => {
    renderAt('/')
    const before = win('About').style

    const [left, width] = [parseFloat(before.left), parseFloat(before.width)]
    press('About', { key: 'ArrowRight' })
    expect(parseFloat(win('About').style.left)).toBeGreaterThan(left)

    press('About', { key: 'ArrowRight', shiftKey: true })
    expect(parseFloat(win('About').style.width)).toBeGreaterThan(width)
  })
})

describe('dragging', () => {
  // jsdom has no layout, so pointer coordinates are the workspace's own.
  it('snaps to the left half when released at the left edge, and restores when dragged away', () => {
    renderAt('/')
    const bar = titlebar('About')
    const size = parseFloat(win('About').style.width)

    fireEvent.pointerDown(bar, { clientX: 400, clientY: 50, button: 0, pointerId: 1 })
    fireEvent.pointerMove(bar, { clientX: 200, clientY: 120, pointerId: 1 })
    fireEvent.pointerMove(bar, { clientX: 2, clientY: 200, pointerId: 1 })
    fireEvent.pointerUp(bar, { clientX: 2, clientY: 200, pointerId: 1 })
    expect(win('About')).toHaveAttribute('data-mode', 'left')

    fireEvent.pointerDown(bar, { clientX: 100, clientY: 20, button: 0, pointerId: 1 })
    fireEvent.pointerMove(bar, { clientX: 300, clientY: 150, pointerId: 1 })
    fireEvent.pointerUp(bar, { clientX: 300, clientY: 150, pointerId: 1 })
    expect(win('About')).toHaveAttribute('data-mode', 'normal')
    expect(parseFloat(win('About').style.width)).toBe(size)
  })

  it('resizes from the corner', () => {
    renderAt('/')
    const corner = win('About').querySelector('.jw-resize')!
    const width = parseFloat(win('About').style.width)

    fireEvent.pointerDown(corner, { clientX: 500, clientY: 400, button: 0, pointerId: 1 })
    fireEvent.pointerMove(corner, { clientX: 580, clientY: 440, pointerId: 1 })
    fireEvent.pointerUp(corner, { clientX: 580, clientY: 440, pointerId: 1 })

    expect(parseFloat(win('About').style.width)).toBe(width + 80)
  })
})

describe('terminal', () => {
  const run = (command: string) => {
    const input = screen.getByRole('textbox', { name: 'Command' })
    fireEvent.change(input, { target: { value: command } })
    fireEvent.submit(input.closest('form')!)
  }

  it('runs a command and shows its output', () => {
    renderAt('/')
    fireEvent.click(dock().getByRole('button', { name: 'Terminal' }))

    run('whoami')

    expect(
      within(screen.getByRole('log')).getByText(/senior software engineer/i),
    ).toBeInTheDocument()
  })

  it('opens a window from open <name>', () => {
    renderAt('/')
    fireEvent.click(dock().getByRole('button', { name: 'Terminal' }))

    run('open resume')

    expect(win('Resume')).not.toHaveAttribute('hidden')
  })

  it('clears the screen', () => {
    renderAt('/')
    fireEvent.click(dock().getByRole('button', { name: 'Terminal' }))
    run('help')
    expect(within(screen.getByRole('log')).getAllByText(/./).length).toBeGreaterThan(3)

    run('clear')

    expect(within(screen.getByRole('log')).queryAllByText(/./)).toHaveLength(0)
  })

  it('switches the theme', () => {
    document.documentElement.classList.add('dark')
    renderAt('/')
    fireEvent.click(dock().getByRole('button', { name: 'Terminal' }))

    run('theme light')

    expect(document.documentElement).not.toHaveClass('dark')
  })
})

describe('sites', () => {
  const featured = projects.filter((p) => p.url && !p.noEmbed)[0]
  const denied = projects.find((p) => p.noEmbed && p.url && p.name === 'World Clock')!

  it('opens a framable site in the Browser window', () => {
    renderAt('/portfolio')

    fireEvent.click(screen.getByRole('link', { name: `Visit ${featured.name}` }))

    const frame = within(win('Browser')).getByTitle(new URL(featured.url!).host)
    expect(frame).toHaveAttribute('src', featured.url)
  })

  // clock.jacksonwearn.com sends X-Frame-Options: DENY, so a frame would be a
  // blank error page. Its Visit link is left alone and opens a real tab.
  it('leaves a site that refuses framing to open in a new tab', () => {
    renderAt('/portfolio')
    const link = screen.getByRole('link', { name: `Visit ${denied.name}` })

    const allowed = fireEvent.click(link)

    expect(allowed).toBe(true)
    expect(link).toHaveAttribute('target', '_blank')
    expect(findWin('Browser')).toBeNull()
  })

  it('opens the World Clock icon in a new tab, not the Browser window', () => {
    const open = vi.fn()
    vi.stubGlobal('open', open)
    renderAt('/')

    fireEvent.click(screen.getByRole('button', { name: 'World Clock' }))

    expect(open).toHaveBeenCalledWith(denied.url, '_blank', 'noopener,noreferrer')
    expect(findWin('Browser')).toBeNull()
  })

  it('lets a modified click through to the browser', () => {
    renderAt('/portfolio')

    fireEvent.click(screen.getByRole('link', { name: `Visit ${featured.name}` }), { metaKey: true })

    expect(findWin('Browser')).toBeNull()
  })

  it('has bookmarks and a New tab button, with World Clock as a real new-tab link', () => {
    renderAt('/')
    fireEvent.click(dock().getByRole('button', { name: 'Browser' }))
    const browser = within(win('Browser'))

    expect(browser.getByRole('button', { name: 'New tab' })).toBeInTheDocument()
    const clock = browser.getByRole('link', { name: /World Clock/ })
    expect(clock).toHaveAttribute('href', 'https://clock.jacksonwearn.com')
    expect(clock).toHaveAttribute('target', '_blank')

    fireEvent.click(browser.getByRole('button', { name: 'Borderline' }))
    expect(browser.getByTitle('borderline.golf')).toBeInTheDocument()

    fireEvent.click(browser.getByRole('button', { name: 'New tab' }))
    expect(browser.queryByTitle('borderline.golf')).toBeNull()
  })
})

describe('contact', () => {
  it('opens the labelled form from About', () => {
    renderAt('/')

    fireEvent.click(screen.getByRole('button', { name: 'Say hi' }))

    const contact = within(win('Contact'))
    expect(contact.getByLabelText('Name')).toBeRequired()
    expect(contact.getByLabelText('Email')).toBeRequired()
    expect(contact.getByLabelText('Message')).toBeRequired()
  })
})

describe('phone', () => {
  const phone = () => {
    vi.stubGlobal('innerWidth', 390)
    vi.stubGlobal('innerHeight', 780)
  }

  it('shows a home screen at / and a full-screen window for each icon', () => {
    phone()
    renderAt('/')

    expect(win('About')).toHaveAttribute('hidden')

    fireEvent.click(screen.getByRole('button', { name: 'Resume.pdf' }))

    expect(win('Resume')).not.toHaveAttribute('hidden')
    expect(win('About')).toHaveAttribute('hidden')
  })

  it('still opens the window a deep link points at', () => {
    phone()
    renderAt('/resume')

    expect(win('Resume')).not.toHaveAttribute('hidden')
  })

  it('goes back to the home screen when the window is minimized', () => {
    phone()
    renderAt('/resume')

    act(() => screen.getByRole('button', { name: 'Minimize Resume' }).click())

    expect(win('Resume')).toHaveAttribute('hidden')
  })
})
