import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { projects } from '../content/projects'
import { resume } from '../content/resume'
import reading from '../phone/open-meteo.reading.json'

afterEach(() => vi.unstubAllGlobals())

const renderAt = (path = '/') =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )

// For the tests of what floating windows do.
const floating = () => localStorage.setItem('tidy', 'off')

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
// The prompt is the command field's label, drawn in pieces that each end at a
// slash, so no one element holds its whole text.
const promptText = () =>
  (screen.getByRole('textbox', { name: 'Command' }) as HTMLInputElement).labels?.[0]?.textContent

// The home page opens About alone; these are for the tests that need a second window.
const renderWithWork = (path = '/') => {
  const rendered = renderAt(path)
  fireEvent.click(dock().getByRole('button', { name: 'Selected work' }))
  return rendered
}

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
    renderWithWork('/')
    expect(win('Selected work')).toHaveAttribute('data-front')

    fireEvent.pointerDown(win('About'))

    expect(win('About')).toHaveAttribute('data-front')
    expect(win('Selected work')).not.toHaveAttribute('data-front')
  })
})

describe('animation', () => {
  afterEach(() => {
    delete (HTMLElement.prototype as { animate?: unknown }).animate
  })

  // jsdom has no Web Animations. Stubbing animate makes the minimize take time,
  // so the window must stay on screen until the animation says it has landed.
  const stubAnimate = () => {
    const runs: { keyframes: Keyframe[]; onfinish: (() => void) | null; cancel: () => void }[] = []
    ;(HTMLElement.prototype as { animate?: unknown }).animate = vi.fn((keyframes: Keyframe[]) => {
      const run = { keyframes, onfinish: null as (() => void) | null, cancel: () => {} }
      runs.push(run)
      return run
    })
    return runs
  }

  it('shrinks a minimized window toward the dock before hiding it', () => {
    const runs = stubAnimate()
    renderAt('/')

    fireEvent.click(screen.getByRole('button', { name: 'Minimize About' }))

    // The genie bends the window: copies of it are cut into strips, and each
    // strip gets its own squeeze, so the bottom narrows well before the top.
    const strips = runs.slice(1)
    expect(strips.length).toBeGreaterThanOrEqual(8)
    expect(document.querySelectorAll('[data-genie]')).toHaveLength(strips.length)
    const middle = (run: (typeof runs)[number]) =>
      run.keyframes[Math.floor(run.keyframes.length / 2)]
    const widthAt = (run: (typeof runs)[number]) =>
      Number(/scale\(([\d.e-]+),/.exec(String(middle(run).transform))![1])
    expect(widthAt(strips[strips.length - 1])).toBeLessThan(widthAt(strips[0]))
    expect(win('About')).not.toHaveAttribute('hidden')

    act(() => runs[0].onfinish?.())

    expect(win('About')).toHaveAttribute('hidden')
    expect(document.querySelectorAll('[data-genie]')).toHaveLength(0)
  })

  it('grows a restored window out of the dock', () => {
    const runs = stubAnimate()
    renderAt('/')
    fireEvent.click(screen.getByRole('button', { name: 'Minimize About' }))
    const minimizeRuns = runs.length
    act(() => runs[0].onfinish?.())

    fireEvent.click(dock().getByRole('button', { name: 'About' }))

    expect(win('About')).not.toHaveAttribute('hidden')
    expect(runs.length).toBe(minimizeRuns * 2)
    // The same frames as the minimize, played backwards: the first strip starts
    // squeezed into the dock and ends at full size.
    const strip = runs[minimizeRuns + 1].keyframes
    expect(strip[0]).toMatchObject({ opacity: 0 })
    expect(strip[strip.length - 1]).toMatchObject({
      opacity: 1,
      transform: expect.stringMatching(/scale\(1, 1\)/),
    })
    act(() => runs[minimizeRuns].onfinish?.())
    expect(document.querySelectorAll('[data-genie]')).toHaveLength(0)
  })

  it('skips the animation for visitors who ask for reduced motion', () => {
    const runs = stubAnimate()
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('reduce'),
      media: query,
    }))
    renderAt('/')

    fireEvent.click(screen.getByRole('button', { name: 'Minimize About' }))

    expect(runs).toHaveLength(0)
    expect(win('About')).toHaveAttribute('hidden')
  })

  it('glides when maximized, but not while the title bar is being dragged', () => {
    renderAt('/')

    fireEvent.click(screen.getByRole('button', { name: 'Maximize About' }))
    expect(win('About')).toHaveAttribute('data-gliding')

    const bar = titlebar('About')
    fireEvent.pointerDown(bar, { button: 0, clientX: 300, clientY: 100, pointerId: 1 })
    fireEvent.pointerMove(bar, { buttons: 1, clientX: 340, clientY: 140, pointerId: 1 })
    expect(win('About')).not.toHaveAttribute('data-gliding')
  })
})

describe('the About window', () => {
  // The ask: a button that only focuses the already open Selected
  // work window feels like nothing is happening.
  it('opens the Projects window, which is not open on arrival', () => {
    renderAt('/')
    expect(screen.queryByRole('region', { name: 'Projects' })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'See all projects' }))

    expect(screen.getByRole('region', { name: 'Projects' })).toBeInTheDocument()
  })

  // The ask: a See resume button on the About window that opens Resume.
  it('opens the Resume window, which is not open on arrival', () => {
    renderAt('/')
    expect(screen.queryByRole('region', { name: 'Resume' })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'See resume' }))

    expect(screen.getByRole('region', { name: 'Resume' })).toBeInTheDocument()
  })
})

describe('dock labels', () => {
  it('names every dock icon for a hover label', () => {
    renderAt('/')

    for (const button of dock().getAllByRole('button')) {
      expect(button.getAttribute('data-tip')).toBe(button.getAttribute('aria-label'))
    }
    expect(dock().getByRole('link', { name: 'GitHub' })).toHaveAttribute('data-tip', 'GitHub')
  })

  // The ask: no "Trash" text under the icon, since it kept
  // full-screen windows from reaching the dock; a hover label instead.
  it('shows the trash as an icon with a hover label and no text under it', () => {
    renderAt('/')

    const trash = screen.getByRole('button', { name: 'Trash' })
    expect(trash).toHaveAttribute('data-tip', 'Trash')
    expect(trash.textContent).toBe('')
  })
})

describe('show desktop', () => {
  const desktop = () => document.querySelector<HTMLElement>('.jw-workspace')!

  it('moves every window off screen on a click of the bare desktop, and back on a second', () => {
    renderAt('/')

    fireEvent.click(desktop())

    for (const w of wins()) {
      expect(w).toHaveAttribute('inert')
      expect(w.style.translate).toMatch(/^-?\d+(\.\d+)?px/)
    }
    expect(dock().getByRole('button', { name: 'Show desktop' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    fireEvent.click(desktop())

    for (const w of wins()) {
      expect(w).not.toHaveAttribute('inert')
      expect(w.style.translate).toBe('')
    }
  })

  it('works from the dock for keyboard users', () => {
    renderAt('/')

    fireEvent.click(dock().getByRole('button', { name: 'Show desktop' }))
    expect(win('About')).toHaveAttribute('inert')

    fireEvent.click(dock().getByRole('button', { name: 'Show desktop' }))
    expect(win('About')).not.toHaveAttribute('inert')
  })

  it('slides each window toward the nearer side', () => {
    renderWithWork('/')

    fireEvent.click(desktop())

    expect(parseFloat(win('About').style.translate)).toBeLessThan(0)
    expect(parseFloat(win('Selected work').style.translate)).toBeGreaterThan(0)
  })

  it('brings the windows back when something is opened', () => {
    renderAt('/')
    fireEvent.click(desktop())

    fireEvent.click(dock().getByRole('button', { name: 'Terminal' }))

    expect(win('About')).not.toHaveAttribute('inert')
  })

  it('leaves the desktop alone when a window or an icon is clicked', () => {
    renderAt('/')

    fireEvent.click(win('About'))

    expect(win('About')).not.toHaveAttribute('inert')
  })
})

describe('keyboard', () => {
  beforeEach(floating)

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

// The ask: open windows adjust when the browser is made smaller, and come back
// when it is made larger. The sizes are the reporter's.
describe('resizing the browser', () => {
  beforeEach(floating)

  const resizeTo = (w: number, h: number) => {
    vi.stubGlobal('innerWidth', w)
    vi.stubGlobal('innerHeight', h)
    fireEvent(window, new Event('resize'))
  }
  const box = (name: string) => {
    const { left, width } = win(name).style
    return { left, width }
  }

  // A window opens over the previous one, so it is dragged to the right. About stands in the middle
  // alone, so the pair slides left together and Selected work keeps its width in 919px.
  const dragToSide = () => {
    const bar = titlebar('Selected work')
    fireEvent.pointerDown(bar, { clientX: 400, clientY: 40, button: 0, pointerId: 1 })
    fireEvent.pointerMove(bar, { buttons: 1, clientX: 850, clientY: 40, pointerId: 1 })
    fireEvent.pointerUp(bar, { clientX: 850, clientY: 40, pointerId: 1 })
  }

  it('draws Selected work inside a narrower browser, and where it was in a wider one', () => {
    resizeTo(1470, 811)
    renderWithWork('/')
    dragToSide()
    expect(box('Selected work')).toEqual({ left: '700px', width: '600px' })

    resizeTo(919, 811)
    expect(box('Selected work')).toEqual({ left: '303px', width: '600px' })

    resizeTo(1470, 811)
    expect(box('Selected work')).toEqual({ left: '700px', width: '600px' })
  })

  it('un-snaps from the keyboard to the place the window had, not to one a small browser gave', () => {
    resizeTo(1470, 811)
    renderWithWork('/')
    dragToSide()
    const bar = titlebar('Selected work')
    fireEvent.keyDown(bar, { key: 'ArrowRight', altKey: true })

    resizeTo(919, 811)
    fireEvent.keyDown(bar, { key: 'ArrowDown', altKey: true })
    expect(box('Selected work')).toEqual({ left: '303px', width: '600px' })

    resizeTo(1470, 811)
    expect(box('Selected work')).toEqual({ left: '700px', width: '600px' })
  })
})

describe('dragging', () => {
  beforeEach(floating)

  // jsdom has no layout, so pointer coordinates are the workspace's own.
  it('snaps to the left half when released at the left edge, and restores when dragged away', () => {
    renderAt('/')
    const bar = titlebar('About')
    const size = parseFloat(win('About').style.width)

    fireEvent.pointerDown(bar, { clientX: 400, clientY: 50, button: 0, pointerId: 1 })
    fireEvent.pointerMove(bar, { buttons: 1, clientX: 200, clientY: 120, pointerId: 1 })
    fireEvent.pointerMove(bar, { buttons: 1, clientX: 2, clientY: 200, pointerId: 1 })
    fireEvent.pointerUp(bar, { clientX: 2, clientY: 200, pointerId: 1 })
    expect(win('About')).toHaveAttribute('data-mode', 'left')

    fireEvent.pointerDown(bar, { clientX: 100, clientY: 20, button: 0, pointerId: 1 })
    fireEvent.pointerMove(bar, { buttons: 1, clientX: 300, clientY: 150, pointerId: 1 })
    fireEvent.pointerUp(bar, { clientX: 300, clientY: 150, pointerId: 1 })
    expect(win('About')).toHaveAttribute('data-mode', 'normal')
    expect(parseFloat(win('About').style.width)).toBe(size)
  })

  it('resizes from the corner', () => {
    renderAt('/')
    const corner = win('About').querySelector('.jw-resize')!
    const width = parseFloat(win('About').style.width)

    fireEvent.pointerDown(corner, { clientX: 500, clientY: 400, button: 0, pointerId: 1 })
    fireEvent.pointerMove(corner, { buttons: 1, clientX: 580, clientY: 440, pointerId: 1 })
    fireEvent.pointerUp(corner, { clientX: 580, clientY: 440, pointerId: 1 })

    expect(parseFloat(win('About').style.width)).toBe(width + 80)
  })
})

// Windows are arranged so none covers another, and a switch lets them float.
describe('Tidy', () => {
  const resizeTo = (w: number, h: number) => {
    vi.stubGlobal('innerWidth', w)
    vi.stubGlobal('innerHeight', h)
    fireEvent(window, new Event('resize'))
  }
  const at = (name: string) => {
    const { left, top, width, height } = win(name).style
    return [left, top, width, height].map((n) => parseFloat(n))
  }
  const menubar = () => within(screen.getByRole('navigation', { name: 'Main' }))
  const tidy = () => screen.getByRole('button', { name: 'Tidy' })
  const tabbableIcons = () =>
    [...document.querySelectorAll<HTMLElement>('.jw-icons button')]
      .filter((icon) => icon.tabIndex >= 0)
      .map((icon) => icon.textContent)

  it('is on for a new visitor, and remembers being turned off', () => {
    const { unmount } = renderAt('/')
    expect(tidy()).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(tidy())
    unmount()
    renderAt('/')

    expect(tidy()).toHaveAttribute('aria-pressed', 'false')
    expect(win('About').querySelector('.jw-resize')).not.toBeNull()
  })

  // The ask: an icon in place of the words "Tidy: on", with the state in a
  // hover label like the dock's, and told by the icon's shape, not its colour.
  it('says whether it is on in a hover label and in the shape of its icon', () => {
    renderAt('/')
    const shape = () => tidy().querySelector('path')!.getAttribute('d')
    const onShape = shape()
    expect(tidy()).toHaveAttribute('data-tip', 'Tidy windows: on')
    expect(tidy().textContent).toBe('')

    fireEvent.click(tidy())

    expect(tidy()).toHaveAttribute('data-tip', 'Tidy windows: off')
    expect(shape()).not.toBe(onShape)
  })

  it('arranges a new window beside the others, and gives back their own places when off', () => {
    resizeTo(2560, 1440)
    renderAt('/')
    const started = at('About')
    fireEvent.click(menubar().getByRole('button', { name: 'Contact' }))
    const [about, contact] = [at('About'), at('Contact')]
    expect(contact[0]).toBeGreaterThan(about[0] + about[2])

    fireEvent.click(tidy())

    expect(at('Contact')).not.toEqual(contact)
    expect(about).not.toEqual(started)
    expect(at('About')).toEqual(started)
  })

  it('swaps a window with the one it is dropped on, and says so first', () => {
    resizeTo(1470, 811)
    renderWithWork('/')
    const bar = titlebar('About')

    fireEvent.pointerDown(bar, { clientX: 400, clientY: 40, button: 0, pointerId: 1 })
    fireEvent.pointerMove(bar, { buttons: 1, clientX: 900, clientY: 200, pointerId: 1 })
    expect(screen.getByRole('status')).toHaveTextContent('Swap with Selected work')
    fireEvent.pointerUp(bar, { clientX: 900, clientY: 200, pointerId: 1 })

    expect(screen.queryByRole('status')).toBeNull()
    expect(at('Selected work')[0]).toBe(250)
    expect(at('About')[0]).toBe(870)
  })

  it('swaps neighbours with the arrow keys on a title bar, and resizes with Shift', () => {
    resizeTo(1470, 811)
    renderWithWork('/')
    expect(titlebar('About')).toHaveAccessibleDescription(/arrow keys swap the window/i)

    fireEvent.keyDown(titlebar('About'), { key: 'ArrowRight' })
    expect(at('Selected work')[0]).toBe(250)
    expect(at('About')[0]).toBe(870)

    // Selected work has free space beyond About, so About keeps its width.
    fireEvent.keyDown(titlebar('Selected work'), { key: 'ArrowRight', shiftKey: true })
    expect(at('Selected work')[2]).toBe(624)
    expect(at('About')[2]).toBe(430)
  })

  // The approved handles: a corner on every window, and each free edge and gap.
  it('gives a lone window a corner and two edges, and drags them', () => {
    resizeTo(1470, 811)
    renderAt('/')
    const handles = () => [...document.querySelectorAll<HTMLElement>('[data-seam]')]
    expect(handles().map((h) => h.dataset.seam)).toEqual(['bottom', 'right'])
    const pull = (handle: Element, x: number, y: number) => {
      fireEvent.pointerDown(handle, { button: 0, pointerId: 1, clientX: 0, clientY: 0 })
      fireEvent.pointerMove(handle, { buttons: 1, pointerId: 1, clientX: x, clientY: y })
      fireEvent.pointerUp(handle, { pointerId: 1 })
    }

    pull(handles()[0], 50, -40)
    expect([at('About')[2], at('About')[3]]).toEqual([430, 600])
    pull(handles()[1], 50, -40)
    expect([at('About')[2], at('About')[3]]).toEqual([480, 600])
    pull(win('About').querySelector('.jw-resize')!, 20, 20)
    expect([at('About')[2], at('About')[3]]).toEqual([500, 620])
  })

  // A release can go missing, as when a browser loses the pointer at its edge.
  it('ends a drag once a move comes with no button held', () => {
    resizeTo(1470, 811)
    renderAt('/')
    const size = () => [at('About')[2], at('About')[3]]
    const corner = win('About').querySelector('.jw-resize')!
    const bottom = document.querySelector('[data-seam="bottom"]')!

    for (const [handle, x, y] of [
      [corner, 20, -20],
      [bottom, 0, -20],
    ] as const) {
      fireEvent.pointerDown(handle, { button: 0, pointerId: 1, clientX: 0, clientY: 0 })
      fireEvent.pointerMove(handle, { buttons: 1, pointerId: 1, clientX: x, clientY: y })
      const left = size()
      fireEvent.pointerMove(handle, { buttons: 0, pointerId: 1, clientX: -500, clientY: -500 })
      fireEvent.pointerMove(handle, { buttons: 1, pointerId: 1, clientX: 90, clientY: 90 })
      expect(size()).toEqual(left)
    }

    const bar = titlebar('About')
    fireEvent.pointerDown(bar, { button: 0, pointerId: 1, clientX: 400, clientY: 40 })
    fireEvent.pointerMove(bar, { buttons: 0, pointerId: 1, clientX: 900, clientY: 200 })
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('takes the edge handles away while a window fills the screen', () => {
    resizeTo(1470, 811)
    renderAt('/')

    fireEvent.doubleClick(titlebar('About'))

    expect(document.querySelectorAll('[data-seam]')).toHaveLength(0)
  })

  it('swaps and resizes up and down a column with the arrow keys', () => {
    resizeTo(919, 811)
    renderWithWork('/')
    for (const name of ['Projects', 'Games']) {
      fireEvent.click(dock().getByRole('button', { name }))
    }
    const [, top, , height] = at('About')
    expect([top, height]).toEqual([12, 340])

    fireEvent.keyDown(titlebar('About'), { key: 'ArrowDown' })
    expect([at('About')[1], at('About')[3]]).toEqual([364, 340])

    // At the bottom of its column, About grows by taking from the one above.
    fireEvent.keyDown(titlebar('About'), { key: 'ArrowDown', shiftKey: true })
    expect([at('About')[1], at('About')[3]]).toEqual([340, 364])
  })

  it('leaves full screen on an arrow key before rearranging anything', () => {
    resizeTo(1470, 811)
    renderAt('/')
    for (const shiftKey of [false, true]) {
      fireEvent.doubleClick(titlebar('About'))
      expect(win('About')).toHaveAttribute('data-mode', 'full')

      fireEvent.keyDown(titlebar('About'), { key: 'ArrowRight', shiftKey })

      expect(win('About')).toHaveAttribute('data-mode', 'normal')
      expect([at('About')[0], at('About')[2]]).toEqual([520, 430])
    }
  })

  it('resizes both neighbours when the gap between them is dragged', () => {
    resizeTo(919, 811)
    renderWithWork('/')
    const before = [at('About')[2], at('Selected work')[2]]
    const gap = document.querySelector('[data-seam="col"]')!

    fireEvent.pointerDown(gap, { clientX: 500, clientY: 300, button: 0, pointerId: 1 })
    fireEvent.pointerMove(gap, { buttons: 1, clientX: 520, clientY: 300, pointerId: 1 })
    fireEvent.pointerUp(gap, { clientX: 520, clientY: 300, pointerId: 1 })

    expect([at('About')[2], at('Selected work')[2]]).toEqual([before[0] + 20, before[1] - 20])
  })

  // Covered icons stay in the page, so focus must not land on one nobody can see.
  it('leaves only the desktop icons a window covers whole out of the tab order', () => {
    resizeTo(1100, 811)
    renderWithWork('/')
    // About's left edge crosses the first column of icons and lies left of the second.
    expect(at('About')[0]).toBe(36)
    expect(tabbableIcons()).toEqual(['About me.txt', 'Projects', 'Resume.pdf', 'Terminal'])

    fireEvent.click(dock().getByRole('button', { name: 'Show desktop' }))

    expect(tabbableIcons()).toHaveLength(8)
  })

  it('arranges nothing while the browser is small enough for the phone version', () => {
    resizeTo(1470, 811)
    renderAt('/')
    resizeTo(500, 811)
    resizeTo(1470, 811)

    expect(at('About')[0]).toBe(520)
    expect(tidy()).toHaveAttribute('aria-pressed', 'true')
  })
})

// The ask: on larger screens the desktop looked goofy, so make it use the space, and keep tidying
// working there. The home page opens About alone, and a lone window stands in the middle at every
// size a desktop has. The numbers are the approved plan's.
describe('a screen larger than a laptop’s', () => {
  const resizeTo = (w: number, h: number) => {
    vi.stubGlobal('innerWidth', w)
    vi.stubGlobal('innerHeight', h)
    fireEvent(window, new Event('resize'))
  }
  const at = (name: string) => {
    const { left, top, width, height } = win(name).style
    return [left, top, width, height].map((n) => parseFloat(n))
  }
  const openNames = () =>
    ['About', 'Projects', 'Resume', 'Selected work', 'Terminal'].filter(
      (name) => findWin(name) && !findWin(name)!.hidden,
    )
  const openFromDock = (...names: string[]) =>
    names.forEach((name) => fireEvent.click(dock().getByRole('button', { name })))
  const openTerminal = () => openFromDock('Terminal')

  // The ask: a lone window in the middle, on smaller screens as well.
  it.each([
    [1100, 811, [335, 43, 430, 640]],
    [1470, 811, [520, 43, 430, 640]],
    [1728, 996, [649, 135, 430, 640]],
    [1920, 970, [708, 122, 505, 640]],
    [2560, 1325, [1000, 300, 560, 640]],
  ])('opens About alone in the middle of a %i by %i screen', (w, h, rect) => {
    resizeTo(w, h)
    renderAt('/')

    expect(openNames()).toEqual(['About'])
    expect(at('About')).toEqual(rect)
  })

  it('opens a window a link names alone and in the middle of a laptop too', () => {
    resizeTo(1470, 811)
    renderAt('/resume')

    expect(openNames()).toEqual(['Resume'])
    expect(at('Resume')).toEqual([415, 83, 640, 560])
  })

  it('opens Selected work and Resume beside About in the middle, newest in front', () => {
    resizeTo(2560, 1325)
    renderAt('/')

    openFromDock('Selected work', 'Resume')

    expect(openNames()).toEqual(['About', 'Resume', 'Selected work'])
    expect(at('About')).toEqual([250, 70, 560, 640])
    expect(at('Selected work')).toEqual([830, 70, 800, 1100])
    expect(at('Resume')).toEqual([1650, 70, 800, 1100])
    expect(Number(win('Resume').style.zIndex)).toBeGreaterThan(Number(win('About').style.zIndex))
  })

  it('opens a fourth window under About and clear of the rest, with Tidy on', () => {
    resizeTo(2560, 1325)
    renderAt('/')
    openFromDock('Selected work', 'Resume')

    openTerminal()

    const boxes = ['About', 'Selected work', 'Resume', 'Terminal'].map((n) => [n, at(n)] as const)
    const [x, y] = at('Terminal')
    expect(x).toBe(at('About')[0])
    expect(y).toBeGreaterThanOrEqual(at('About')[1] + at('About')[3])
    for (const [i, [name, a]] of boxes.entries()) {
      for (const [other, b] of boxes.slice(i + 1)) {
        const apart =
          a[0] + a[2] <= b[0] || b[0] + b[2] <= a[0] || a[1] + a[3] <= b[1] || b[1] + b[3] <= a[1]
        expect(apart, `${name} and ${other}`).toBe(true)
      }
    }
  })

  it('opens a fourth floating window clear of About', () => {
    localStorage.setItem('tidy', 'off')
    resizeTo(2560, 1325)
    renderAt('/')
    openFromDock('Selected work', 'Resume')

    openTerminal()

    const [about, terminal] = [at('About'), at('Terminal')]
    const apart =
      about[0] + about[2] <= terminal[0] ||
      terminal[0] + terminal[2] <= about[0] ||
      about[1] + about[3] <= terminal[1] ||
      terminal[1] + terminal[3] <= about[1]
    expect(apart).toBe(true)
  })

  it.each([
    ['/resume', 'Resume', [880, 70, 800, 1100]],
    ['/portfolio', 'Projects', [800, 270, 960, 700]],
  ])('opens only the window %s names, larger and centred', (path, name, rect) => {
    resizeTo(2560, 1325)
    renderAt(path)

    expect(openNames()).toEqual([name])
    expect(at(name)).toEqual(rect)
  })

  it.each(['on', 'off'])(
    'never opens or closes a window as the browser changes size, with Tidy %s',
    (setting) => {
      localStorage.setItem('tidy', setting)
      resizeTo(2560, 1325)
      renderAt('/')
      openFromDock('Selected work', 'Resume')
      const places = () => ['About', 'Selected work', 'Resume'].map(at)
      const first = places()

      resizeTo(1470, 811)
      expect(openNames()).toEqual(['About', 'Resume', 'Selected work'])

      resizeTo(2560, 1325)
      expect(openNames()).toEqual(['About', 'Resume', 'Selected work'])
      expect(places()).toEqual(first)
    },
  )

  it('keeps two windows when a laptop’s browser grows, at their larger sizes', () => {
    resizeTo(1470, 811)
    renderAt('/')
    openFromDock('Selected work')

    resizeTo(2560, 1325)

    expect(openNames()).toEqual(['About', 'Selected work'])
    expect([at('About')[2], at('Selected work')[2]]).toEqual([560, 800])
  })

  it('leaves a floating window the visitor moved where it is as the browser grows', () => {
    localStorage.setItem('tidy', 'off')
    resizeTo(2560, 1325)
    renderAt('/')
    fireEvent.keyDown(titlebar('About'), { key: 'ArrowDown' })
    const moved = at('About')

    resizeTo(3440, 1325)

    expect(at('About')).toEqual(moved)
  })

  // 1920 is between the two, where the block is only part of the way to what its content
  // can use. Only About and Resume make it narrower than the screen.
  it.each([
    ['gap', '[data-seam="col"]', 10, 0],
    ['bottom edge', '[data-seam="bottom"]', 0, -40],
  ])('keeps the block where it is while a %s is dragged', (_, handle, x, y) => {
    resizeTo(1920, 970)
    renderAt('/')
    openFromDock('Resume')
    const span = () => [at('About')[0], at('Resume')[0] + at('Resume')[2]]
    const before = span()
    const edge = document.querySelector(handle)!

    fireEvent.pointerDown(edge, { button: 0, pointerId: 1, clientX: 0, clientY: 0 })
    fireEvent.pointerMove(edge, { buttons: 1, pointerId: 1, clientX: x, clientY: y })
    expect(span()).toEqual(before)
    fireEvent.pointerUp(edge, { pointerId: 1 })
    expect(span()).toEqual(before)
  })

  it('gives a floating window its height back after a short laptop browser', () => {
    localStorage.setItem('tidy', 'off')
    resizeTo(2560, 1325)
    renderAt('/')

    resizeTo(1470, 600)
    resizeTo(1470, 996)

    expect(at('About')[3]).toBe(640)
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

  // A bug fix: a file's blank lines came out with no height, running its paragraphs together.
  it("keeps a file's blank lines", () => {
    renderAt('/')
    fireEvent.click(dock().getByRole('button', { name: 'Terminal' }))

    run('cat contact.eml')

    const shown = [...screen.getByRole('log').querySelectorAll('p')].map((p) => p.textContent)
    expect(shown.slice(-4)).toEqual([
      'To: Jackson Wearn',
      'Subject: hello',
      expect.stringMatching(/^\s+$/),
      'Run open contact.eml for the form.',
    ])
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

  it('shows where it is in the prompt and follows cd', () => {
    renderAt('/')
    fireEvent.click(dock().getByRole('button', { name: 'Terminal' }))
    expect(promptText()).toBe('jackson@jwos:~$')

    run('cd projects')
    run('ls')

    expect(promptText()).toBe('jackson@jwos:~/projects$')
    expect(within(screen.getByRole('log')).getByText('games')).toHaveClass('jw-t-dir')
  })

  it('colours a program green and launches it from its folder', () => {
    renderAt('/')
    fireEvent.click(dock().getByRole('button', { name: 'Terminal' }))

    run('cd games')
    run('ls')
    expect(within(screen.getByRole('log')).getByText('borderline')).toHaveClass('jw-t-exec')
    run('./borderline')

    expect(within(win('Browser')).getByTitle('borderline.golf')).toBeInTheDocument()
  })

  it('switches the theme', () => {
    document.documentElement.classList.add('dark')
    renderAt('/')
    fireEvent.click(dock().getByRole('button', { name: 'Terminal' }))

    run('theme light')

    expect(document.documentElement).not.toHaveClass('dark')
  })
})

describe('terminal tab completion', () => {
  const open = () => {
    renderAt('/')
    fireEvent.click(dock().getByRole('button', { name: 'Terminal' }))
    return screen.getByRole('textbox', { name: 'Command' }) as HTMLInputElement
  }
  const type = (input: HTMLInputElement, value: string) => {
    fireEvent.change(input, { target: { value } })
    input.setSelectionRange(value.length, value.length)
  }
  // fireEvent returns false when the key's default (the focus move) was prevented.
  const tab = (input: HTMLInputElement, shiftKey = false) =>
    !fireEvent.keyDown(input, { key: 'Tab', shiftKey })
  const matches = () => within(screen.getByRole('list', { name: 'Matches' }))

  it('fills in a lone match and keeps the caret after it', () => {
    const input = open()
    type(input, 'cd p')

    expect(tab(input)).toBe(true)

    expect(input.value).toBe('cd projects/')
    expect(input.selectionStart).toBe('cd projects/'.length)
  })

  it('lists matches that share no more letters, folders blue and programs green', () => {
    const input = open()
    type(input, 'cd')
    fireEvent.submit(input.closest('form')!)
    type(input, 'cd games')
    fireEvent.submit(input.closest('form')!)
    type(input, 'cat ')

    tab(input)

    expect(
      matches()
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['borderline', 'hivemind', 'slug.zone'])
    expect(matches().getByText('hivemind')).toHaveClass('jw-t-exec')
    expect(screen.getByRole('status')).toHaveTextContent(
      '3 matches: borderline, hivemind, slug.zone',
    )
  })

  it('steps through matches with Tab and Shift+Tab, wrapping, and says where it is', () => {
    const input = open()
    type(input, 'cat projects/infrastructure/a')
    tab(input)
    const current = () => matches().getByRole('listitem', { current: true }).textContent

    tab(input)
    expect(input.value).toBe('cat projects/infrastructure/agent-hub.md ')
    expect(current()).toBe('agent-hub.md')
    tab(input)
    expect(screen.getByRole('status')).toHaveTextContent('alert-agent.md, 2 of 3')
    tab(input)
    tab(input)
    expect(current()).toBe('agent-hub.md')
    tab(input, true)
    expect(current()).toBe('ansible-runner.md')
    expect(input.value).toBe('cat projects/infrastructure/ansible-runner.md ')
  })

  it('restores what was typed on Escape and closes the list', () => {
    const input = open()
    type(input, 'cd ')
    tab(input)
    tab(input)
    expect(input.value).toBe('cd games/')

    fireEvent.keyDown(input, { key: 'Escape' })

    expect(input.value).toBe('cd ')
    expect(screen.queryByRole('list', { name: 'Matches' })).not.toBeInTheDocument()
  })

  it('keeps the line and closes the list on any other key, and on Enter', () => {
    const input = open()
    type(input, 'cd ')
    tab(input)
    tab(input)
    fireEvent.keyDown(input, { key: 'ArrowLeft' })
    expect(input.value).toBe('cd games/')
    expect(screen.queryByRole('list', { name: 'Matches' })).not.toBeInTheDocument()

    type(input, 'cd ')
    tab(input)
    tab(input)
    expect(screen.getByRole('list', { name: 'Matches' })).toBeInTheDocument()
    fireEvent.submit(input.closest('form')!)
    expect(promptText()).toBe('jackson@jwos:~/games$')
    expect(screen.queryByRole('list', { name: 'Matches' })).not.toBeInTheDocument()
  })

  it('leaves the browser focus move alone with nothing to complete', () => {
    const input = open()
    expect(tab(input)).toBe(false)

    type(input, 'cd ')
    tab(input)
    fireEvent.keyDown(input, { key: 'Escape' })
    type(input, 'echo hi')
    expect(tab(input, true)).toBe(false)
  })

  it('changes nothing when nothing matches', () => {
    const input = open()
    type(input, 'echo hi')

    tab(input)

    expect(input.value).toBe('echo hi')
    expect(screen.queryByRole('list', { name: 'Matches' })).not.toBeInTheDocument()
  })

  it('completes the word before the caret and keeps the text after it', () => {
    const input = open()
    type(input, 'cd p now')
    input.setSelectionRange(4, 4)

    tab(input)

    expect(input.value).toBe('cd projects/ now')
    expect(input.selectionStart).toBe('cd projects/'.length)
  })
})

describe('sites', () => {
  const framable = projects.find((p) => p.url)!
  const self = projects.find((p) => p.name === 'Jackson Wearn')!
  const clock = projects.find((p) => p.name === 'World Clock')!
  // Projects lists files; a file's links show once it is picked.
  const file = (p: (typeof projects)[number]) =>
    screen.getByRole('treeitem', { name: p.featured ? `${p.name}, selected work` : p.name })
  const pick = (p: (typeof projects)[number]) => fireEvent.click(file(p))

  it('opens a framable site in the Browser window', () => {
    renderAt('/portfolio')
    pick(framable)

    fireEvent.click(screen.getByRole('link', { name: `Visit ${framable.name}` }))

    const frame = within(win('Browser')).getByTitle(new URL(framable.url!).host)
    expect(frame).toHaveAttribute('src', framable.url)
  })

  // The ask: World Clock opens inside the Browser window.
  it('frames World Clock in the Browser window', () => {
    renderAt('/portfolio')
    pick(clock)

    fireEvent.click(screen.getByRole('link', { name: `Visit ${clock.name}` }))

    const frame = within(win('Browser')).getByTitle('clock.jacksonwearn.com')
    expect(frame).toHaveAttribute('src', clock.url)
  })

  // The ask: a cheeky alert when opening jacksonwearn.com from within it.
  it('answers opening this site from inside itself with an alert, not a window', () => {
    renderAt('/portfolio')
    pick(self)

    fireEvent.click(screen.getByRole('link', { name: `Visit ${self.name}` }))

    const alert = screen.getByRole('alertdialog', { name: 'Nice try' })
    expect(alert).toHaveAccessibleDescription(/already on jacksonwearn\.com/)
    expect(findWin('Browser')).toBeNull()

    fireEvent.click(within(alert).getByRole('button', { name: 'Fair enough' }))
    expect(screen.queryByRole('alertdialog')).toBeNull()

    // The second try gets it too.
    fireEvent.click(screen.getByRole('link', { name: `Visit ${self.name}` }))
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
  })

  it('lets a modified click through to the browser', () => {
    renderAt('/portfolio')
    pick(framable)

    fireEvent.click(screen.getByRole('link', { name: `Visit ${framable.name}` }), { metaKey: true })

    expect(findWin('Browser')).toBeNull()
  })

  // The ask: a double click does the file's first button.
  it('opens a site in the Browser window on a double click of its file', () => {
    renderAt('/portfolio')

    fireEvent.click(file(clock), { detail: 1 })
    fireEvent.click(file(clock), { detail: 2 })

    const frame = within(win('Browser')).getByTitle('clock.jacksonwearn.com')
    expect(frame).toHaveAttribute('src', clock.url)
  })

  it('has bookmarks and a New tab button', () => {
    renderAt('/')
    fireEvent.click(dock().getByRole('button', { name: 'Browser' }))
    const browser = within(win('Browser'))

    expect(browser.getByRole('button', { name: 'New tab' })).toBeInTheDocument()
    fireEvent.click(browser.getByRole('button', { name: 'Borderline' }))
    expect(browser.getByTitle('borderline.golf')).toBeInTheDocument()

    fireEvent.click(browser.getByRole('button', { name: 'World Clock' }))
    expect(browser.queryByTitle('borderline.golf')).toBeNull()
    expect(browser.getByTitle('clock.jacksonwearn.com')).toBeInTheDocument()

    fireEvent.click(browser.getByRole('button', { name: 'New tab' }))
    expect(browser.queryByTitle('clock.jacksonwearn.com')).toBeNull()
  })

  // The ask: no desktop app per game or per site.
  it('has no desktop icon for any one game or site', () => {
    renderAt('/')

    for (const name of ['Borderline', 'Hivemind', 'World Clock', 'Slug Zone']) {
      expect(screen.queryByRole('button', { name })).toBeNull()
    }
  })
})

describe('contact', () => {
  it('opens a new message from About', () => {
    renderAt('/')

    fireEvent.click(screen.getByRole('button', { name: 'Say hi' }))

    const contact = within(win('Contact'))
    expect(contact.getByLabelText('From')).toBeRequired()
    expect(contact.getByLabelText('Reply to')).toBeRequired()
    expect(contact.getByLabelText('Message')).toBeRequired()
  })
})

// The ask: on a phone the site is a mobile experience, a home screen with apps
// to open, a way to close or go back, and no Terminal.
describe('phone', () => {
  const forecast = vi.fn<typeof fetch>()
  const phone = () => {
    vi.stubGlobal('innerWidth', 390)
    vi.stubGlobal('innerHeight', 780)
    forecast.mockResolvedValue(new Response(JSON.stringify(reading)))
    vi.stubGlobal('fetch', forecast)
  }
  const home = () => screen.queryByRole('navigation', { name: 'Apps' })
  const app = (name: string) => screen.queryByRole('region', { name })
  const tap = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

  const names = (nav: string) =>
    Array.from(
      screen.getByRole('navigation', { name: nav }).children,
      (el) => el.getAttribute('aria-label') ?? el.textContent,
    )

  // An iPad's screen in portrait and on its side. Tablets get the mobile version;
  // a touchscreen laptop, whose main pointer is fine, keeps the desktop.
  it.each([
    [834, 1194, true, true],
    [1194, 834, true, true],
    [1194, 834, false, false],
  ])('at %i by %i with a coarse pointer %s, shows the mobile version %s', (w, h, coarse, is) => {
    phone()
    vi.stubGlobal('innerWidth', w)
    vi.stubGlobal('innerHeight', h)
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: coarse && query === '(pointer: coarse)',
      media: query,
    }))
    renderAt('/')

    expect(home() !== null).toBe(is)
    expect(wins().length === 0).toBe(is)
  })

  // The ask: a grid of apps, and key apps in a dock with a Messages app for the
  // contact form. No Terminal or Trash.
  it('shows a grid of apps and a dock at /, with no windows', () => {
    phone()
    renderAt('/')

    expect(names('Apps')).toEqual(['About', 'Selected work', 'Projects', 'Browser', 'Resume'])
    expect(names('Dock')).toEqual(['GitHub', 'LinkedIn', 'Messages', 'Games'])
    expect(wins()).toHaveLength(0)
  })

  it.each(['About', 'Selected work', 'Projects', 'Games', 'Resume', 'Messages', 'Browser'])(
    'opens %s full screen and goes back to the home screen',
    (name) => {
      phone()
      renderAt('/')

      tap(name)
      expect(app(name)).toBeInTheDocument()
      expect(home()).toBeNull()

      tap('Back')
      expect(home()).toBeInTheDocument()
    },
  )

  // The ask: a "messages" looking app for the contact form, where a message
  // shows above at once as sent, and as delivered only once it has got through.
  it('shows a message as sent at once, then as delivered when the server says so', async () => {
    phone()
    let answer!: (response: Response) => void
    const answered = new Promise<Response>((resolve) => (answer = resolve))
    forecast.mockImplementation(async (url) =>
      url === '/form-submit' ? answered : new Response(JSON.stringify(reading)),
    )
    renderAt('/')

    tap('Messages')
    const type = (name: string, value: string) =>
      fireEvent.change(screen.getByRole('textbox', { name }), { target: { value } })
    type('Name', 'Ada')
    type('Email', 'ada@example.com')
    type('Message', 'Hello there')
    tap('Send')

    // A live region, so each status is also read out.
    const thread = within(screen.getByRole('log'))
    expect(thread.getByText('Hello there')).toBeInTheDocument()
    expect(thread.getByText('Sent')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveValue('')

    await act(async () => answer(new Response('Email sent successfully!')))
    expect(thread.getByText('Delivered')).toBeInTheDocument()
    expect(thread.queryByText('Sent')).toBeNull()
  })

  // The ask: the pages inside feel like mobile apps: lists that
  // lead to a page of their own, and Back returning where you were.
  const k3s = projects.find((p) => p.name === 'k3s-cluster')!
  const sourceLink = () => screen.getByRole('link', { name: 'Source on GitHub' })

  it('opens a project from its category list, and Back returns to that list', () => {
    phone()
    renderAt('/')

    tap('Projects')
    tap('Homelab')
    fireEvent.click(screen.getByRole('button', { name: /k3s-cluster/ }))
    expect(app('k3s-cluster')).toBeInTheDocument()
    expect(sourceLink()).toHaveAttribute('href', k3s.source)

    tap('Back')
    expect(app('Projects')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Homelab' })).toHaveAttribute('aria-pressed', 'true')
  })

  it.each([
    ['Selected work', /k3s-cluster/, 'k3s-cluster'],
    ['Games', /Borderline.*Details/, 'Borderline'],
  ])('opens a page for a project from %s', (from, row, name) => {
    phone()
    renderAt('/')

    tap(from)
    fireEvent.click(screen.getByRole('button', { name: row }))

    expect(app(name)).toBeInTheDocument()
    expect(sourceLink()).toHaveAttribute('href', projects.find((p) => p.name === name)!.source)
  })

  it('opens a job on the resume as its own page', () => {
    phone()
    renderAt('/resume')
    const [job] = resume.experience

    expect(screen.queryByText(job.bullets[0].text)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: new RegExp(job.company) }))

    expect(app(job.company)).toBeInTheDocument()
    expect(screen.getByText(job.bullets[0].text)).toBeInTheDocument()
    tap('Back')
    expect(app('Resume')).toBeInTheDocument()
  })

  it('opens a favorite in the Browser app, and returns to the favorites', () => {
    phone()
    renderAt('/')

    tap('Browser')
    fireEvent.click(screen.getByRole('button', { name: 'Borderline' }))
    expect(screen.getByTitle('borderline.golf')).toBeInTheDocument()

    tap('Favorites')
    expect(screen.queryByTitle('borderline.golf')).toBeNull()
    expect(screen.getByRole('list', { name: 'Bookmarks' })).toBeInTheDocument()
  })

  // The ask: weather and clock widgets. The reading is a real
  // Open-Meteo answer for Atlanta: 47°F, WMO code 3, high 58, low 29.5.
  it('shows Atlanta weather on the home screen, asking for it once', async () => {
    phone()
    renderAt('/')

    const widget = await screen.findByRole('link', { name: /Atlanta.*47°.*Cloudy.*H:58° L:30°/ })
    expect(widget).toHaveAttribute('href', 'https://open-meteo.com/')

    tap('About')
    tap('Back')
    expect(screen.getByRole('link', { name: /47°/ })).toBeInTheDocument()
    expect(forecast).toHaveBeenCalledTimes(1)
  })

  it('says so when the weather cannot be had', async () => {
    phone()
    forecast.mockResolvedValue(new Response('{"error":true}', { status: 429 }))
    renderAt('/')

    expect(await screen.findByRole('link', { name: /--°.*Unavailable/ })).toBeInTheDocument()
  })

  it('shows the time in Atlanta on the clock widget, which opens World Clock', () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-21T00:59:00Z') })
    phone()
    renderAt('/')

    tap('7:59 PM in Atlanta. Open World Clock')

    expect(app('Browser')).toBeInTheDocument()
    expect(screen.getByTitle('clock.jacksonwearn.com')).toBeInTheDocument()
    vi.useRealTimers()
  })

  it('opens one app from another, and back returns through them', () => {
    phone()
    renderAt('/')

    tap('About')
    tap('See all projects')
    expect(app('Projects')).toBeInTheDocument()

    tap('Back')
    expect(app('About')).toBeInTheDocument()
  })

  it('goes straight home from the bar along the bottom', () => {
    phone()
    renderAt('/')

    tap('About')
    tap('See all projects')
    tap('Home')

    expect(home()).toBeInTheDocument()
  })

  it('opens the app a deep link points at, with a way home', () => {
    phone()
    renderAt('/resume')
    expect(app('Resume')).toBeInTheDocument()

    tap('Back')
    expect(home()).toBeInTheDocument()
  })

  it('opens a game in the Browser app', () => {
    phone()
    renderAt('/')

    tap('Games')
    fireEvent.click(screen.getByRole('link', { name: 'Play Borderline' }))

    expect(app('Browser')).toBeInTheDocument()
    expect(screen.getByTitle(/borderline/i)).toBeInTheDocument()
  })

  // The ask: a cheeky alert when opening jacksonwearn.com from within it.
  it('answers opening this site from inside itself with an alert, and stays put', () => {
    phone()
    renderAt('/portfolio')

    fireEvent.click(screen.getByRole('button', { name: /Jackson Wearn/ }))
    fireEvent.click(screen.getByRole('link', { name: 'Visit Jackson Wearn' }))

    fireEvent.click(
      within(screen.getByRole('alertdialog', { name: 'Nice try' })).getByRole('button', {
        name: 'Fair enough',
      }),
    )
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(app('Jackson Wearn')).toBeInTheDocument()
  })
})
