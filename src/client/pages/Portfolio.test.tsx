import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { type Project, categories, projects } from '../content/projects'
import Portfolio from './Portfolio'

afterEach(() => vi.unstubAllGlobals())

const named = (name: string) => projects.find((p) => p.name === name)!
const rowName = (p: Project) => (p.featured ? `${p.name}, selected work` : p.name)
const row = (name: string) => screen.getByRole('treeitem', { name })
const file = (p: Project) => row(rowName(p))
const pick = (p: Project) => fireEvent.click(file(p))
const preview = () => within(screen.getByRole('region', { name: 'Preview' }))
const picked = () => document.querySelector('[aria-selected="true"]')?.getAttribute('aria-label')
const rows = () => screen.queryAllByRole('treeitem').map((r) => r.getAttribute('aria-label'))
const press = (key: string) => fireEvent.keyDown(document.activeElement!, { key })
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
// A real double click is two clicks, numbered by `detail`.
const doubleClick = (get: () => HTMLElement) => {
  fireEvent.click(get(), { detail: 1 })
  fireEvent.click(get(), { detail: 2 })
}
const stubOpen = () => {
  const open = vi.fn()
  vi.stubGlobal('open', open)
  return open
}

describe('Projects as a file browser', () => {
  // The ask: the sections are easy to go through.
  it('has a folder per section, which one click closes and opens', () => {
    render(<Portfolio />)

    for (const category of categories) {
      const folder = row(category.label)
      expect(folder).toHaveAttribute('aria-expanded', 'true')
      fireEvent.click(folder)
      expect(folder).toHaveAttribute('aria-expanded', 'false')
      fireEvent.click(folder)
      expect(folder).toHaveAttribute('aria-expanded', 'true')
    }
  })

  it('lists one file per project', () => {
    render(<Portfolio />)

    expect(rows()).toHaveLength(categories.length + projects.length)
    for (const project of projects) expect(file(project)).toBeInTheDocument()
  })

  // The ask: one click on a project reaches its description and links.
  it('shows the description and links of a file after one click', () => {
    render(<Portfolio />)
    expect(preview().getByRole('heading', { name: 'k3s-cluster' })).toBeInTheDocument()

    pick(named('World Clock'))

    const shown = preview()
    expect(shown.getByRole('heading', { name: 'World Clock' })).toBeInTheDocument()
    expect(shown.getByText(named('World Clock').blurb)).toBeInTheDocument()
    expect(shown.getByRole('link', { name: 'Visit World Clock' })).toBeInTheDocument()
    expect(shown.getByRole('link', { name: 'Source' })).toBeInTheDocument()
  })

  it('gives every project a source link that opens safely', () => {
    render(<Portfolio />)

    for (const project of projects) {
      pick(project)
      const link = preview().getByRole('link', { name: 'Source' })
      expect(link).toHaveAttribute('href', project.source)
      expect(link).toHaveAttribute('target', '_blank')
      expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'))
    }
  })

  it('shows every tag of the picked project', () => {
    render(<Portfolio />)

    for (const project of projects) {
      pick(project)
      const tags = within(preview().getByRole('list', { name: 'Built with' }))
      expect(tags.getAllByRole('listitem').map((li) => li.textContent)).toEqual(project.tags)
    }
  })

  // Several projects are infrastructure with nowhere to visit, so Visit is only
  // there when there is a live site.
  it('offers Visit only when the project has a live url', () => {
    render(<Portfolio />)

    for (const project of projects) {
      pick(project)
      const visit = preview().queryByRole('link', { name: `Visit ${project.name}` })
      if (project.url) {
        expect(visit).toHaveAttribute('href', project.url)
        expect(visit).toHaveAttribute('rel', expect.stringContaining('noopener'))
      } else {
        expect(visit).toBeNull()
      }
    }
  })
})

describe('Projects folders', () => {
  it('shows the name and description of a picked folder', () => {
    render(<Portfolio />)

    for (const category of categories) {
      fireEvent.click(row(category.label))
      expect(preview().getByRole('heading', { name: category.label })).toBeInTheDocument()
      expect(preview().getByText(category.blurb)).toBeInTheDocument()
    }
  })

  // The failure worth catching: a filter that puts every project in the first
  // folder. Every file is still listed, and only the grouping is wrong.
  it('keeps each project inside its own folder', () => {
    render(<Portfolio />)

    for (const category of categories) {
      const before = rows()
      fireEvent.click(row(category.label))
      const hidden = before.filter((name) => !rows().includes(name))
      expect(hidden).toEqual(projects.filter((p) => p.category === category.id).map(rowName))
      fireEvent.click(row(category.label))
    }
  })

  // This sentence was true while the mirrors were being set up and quietly
  // stopped being true once they were. Asserting its absence is cheap.
  it('no longer promises more projects are coming', () => {
    const { container } = render(<Portfolio />)

    expect(container.textContent).not.toMatch(/public snapshots go up/i)
  })
})

// The ask: every control works, from the keyboard too.
describe('Projects keys', () => {
  it('moves with the arrows, Home and End', () => {
    render(<Portfolio />)
    pick(named('World Clock'))

    press('ArrowUp')
    expect(picked()).toBe('Jackson Wearn')
    expect(document.activeElement).toHaveAccessibleName('Jackson Wearn')
    press('ArrowDown')
    press('ArrowDown')
    expect(picked()).toBe('Games')
    press('End')
    expect(picked()).toBe('renovate-config')
    press('Home')
    expect(picked()).toBe('Sites')
  })

  it('closes and opens folders with Left and Right', () => {
    render(<Portfolio />)
    pick(named('World Clock'))

    press('ArrowLeft')
    expect(picked()).toBe('Sites')
    press('ArrowLeft')
    expect(row('Sites')).toHaveAttribute('aria-expanded', 'false')
    press('ArrowRight')
    expect(row('Sites')).toHaveAttribute('aria-expanded', 'true')
    press('ArrowRight')
    expect(picked()).toBe('Anupama & Jackson, selected work')
  })

  it('does the first button of a file on Enter', () => {
    const open = stubOpen()
    render(<Portfolio />)

    pick(named('World Clock'))
    press('Enter')

    expect(open.mock.calls).toEqual([
      ['https://clock.jacksonwearn.com', '_blank', 'noopener,noreferrer'],
    ])
  })
})

describe('Projects double click', () => {
  it('visits the site, or opens the source where there is none', () => {
    const open = stubOpen()
    render(<Portfolio />)

    doubleClick(() => file(named('World Clock')))
    doubleClick(() => file(named('agent-hub')))

    expect(open.mock.calls.map(([url]) => url)).toEqual([
      'https://clock.jacksonwearn.com',
      'https://github.com/jcwearn/agent-hub',
    ])
  })

  // The first click of a double click on a folder icon replaces the folders
  // with its files, so the second lands on a file the visitor never chose.
  it('opens nothing when a folder icon is double clicked', () => {
    const open = stubOpen()
    render(<Portfolio />)
    click('Icons')

    fireEvent.click(screen.getByRole('option', { name: 'Games' }), { detail: 1 })
    fireEvent.click(screen.getByRole('option', { name: 'Borderline' }), { detail: 2 })

    expect(open).not.toHaveBeenCalled()
  })
})

// The ask: Back, Forward, the current folder, List and Icons, and Places.
describe('Projects toolbar and places', () => {
  it('shows folders as icons, and opening one picks its first project', () => {
    render(<Portfolio />)
    click('Icons')
    const options = () => screen.getAllByRole('option').map((o) => o.getAttribute('aria-label'))
    expect(options()).toEqual(categories.map((c) => c.label))

    fireEvent.click(screen.getByRole('option', { name: 'Games' }))
    expect(options()).toEqual(['Borderline', 'Hivemind', 'Slug Zone'])
    expect(picked()).toBe('Borderline')

    press('Backspace')
    expect(options()).toEqual(categories.map((c) => c.label))
    expect(picked()).toBe('Games')
  })

  it('goes back and forward between places, dimming where there is nowhere to go', () => {
    render(<Portfolio />)
    const back = screen.getByRole('button', { name: 'Back' })
    const forward = screen.getByRole('button', { name: 'Forward' })
    expect(back).toBeDisabled()
    expect(forward).toBeDisabled()

    click(/^Selected work/)
    expect(rows()).toEqual([
      'k3s-cluster, selected work',
      'Anupama & Jackson, selected work',
      'homeassistant-config, selected work',
    ])
    click(/^Go/)
    expect(rows()).toEqual(['Hivemind', 'alert-agent', 'agent-hub'])

    fireEvent.click(back)
    expect(rows()).toHaveLength(3)
    expect(picked()).toBe('k3s-cluster, selected work')
    fireEvent.click(forward)
    expect(rows()).toEqual(['Hivemind', 'alert-agent', 'agent-hub'])

    click('Projects')
    expect(rows()).toHaveLength(categories.length + projects.length)
  })

  // The ask: a control that disables or removes itself hands the keyboard to the file list.
  it('keeps the keyboard in the list when Back, Forward or the breadcrumb goes away', () => {
    render(<Portfolio />)
    // A click in jsdom does not focus, so the control is focused first, as a keyboard press leaves it.
    const activate = (name: string) => {
      const button = screen.getByRole('button', { name })
      button.focus()
      fireEvent.click(button)
      return button
    }
    const onPicked = () => {
      expect(document.activeElement).toHaveAttribute('role', 'treeitem')
      expect(document.activeElement).toHaveAttribute('aria-selected', 'true')
    }
    click(/^Selected work/)
    click(/^Go/)

    const back = activate('Back')
    expect(document.activeElement).toBe(back)
    activate('Back')
    onPicked()

    const forward = activate('Forward')
    expect(document.activeElement).toBe(forward)
    activate('Forward')
    onPicked()

    activate('Projects')
    onPicked()
    press('End')
    expect(picked()).toBe('renovate-config')
  })
})

// The ask: a nice animation when a selected project is clicked on. The drawing's animation runs
// when the drawing is put in the page, so a click has to put in a fresh one.
describe('Projects drawing', () => {
  it('is drawn afresh each time a file is clicked, the picked one included', () => {
    render(<Portfolio />)
    const drawing = () =>
      screen.getByRole('region', { name: 'Preview' }).querySelector('svg.jw-art')
    const first = drawing()

    pick(named('k3s-cluster'))

    expect(drawing()).not.toBe(first)
  })
})

describe('Projects search', () => {
  const search = (text: string) =>
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: text } })

  it('lists the matches as you type, and says when there are none', () => {
    render(<Portfolio />)

    search('go')
    expect(rows()).toEqual(['Hivemind', 'alert-agent', 'agent-hub'])

    search('gozzz')
    expect(rows()).toEqual([])
    expect(screen.getByText('Nothing here is called or built with “gozzz”.')).toBeInTheDocument()

    search('')
    expect(rows()).toHaveLength(categories.length + projects.length)
  })
})
