import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { categories, projects } from '../content/projects'
import Portfolio from './Portfolio'

describe('Portfolio', () => {
  // The captain's words: nav so the sections are easy to go through.
  it('has a button per section that scrolls to it', async () => {
    const scrolled: string[] = []
    Element.prototype.scrollIntoView = function (this: Element) {
      scrolled.push(this.id)
    }
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: false, media: q }))
    render(<Portfolio />)

    const nav = within(screen.getByRole('navigation', { name: 'Project sections' }))
    expect(nav.getAllByRole('button').map((b) => b.textContent)).toEqual(
      categories.map((c) => c.label),
    )
    for (const category of categories) {
      fireEvent.click(nav.getByRole('button', { name: category.label }))
    }
    expect(scrolled).toEqual(categories.map((c) => `group-${c.id}`))
    vi.unstubAllGlobals()
  })

  it('renders one card per project', () => {
    render(<Portfolio />)

    expect(screen.getAllByRole('article')).toHaveLength(projects.length)
    for (const project of projects) {
      expect(screen.getByText(project.name)).toBeInTheDocument()
    }
  })

  it('gives every card a source link that opens safely', () => {
    render(<Portfolio />)

    const links = screen.getAllByRole('link', { name: 'Source' })
    expect(links).toHaveLength(projects.length)
    for (const link of links) {
      expect(link).toHaveAttribute('target', '_blank')
      expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'))
    }
  })

  it('renders every tag', () => {
    render(<Portfolio />)

    for (const project of projects) {
      const card = screen.getByText(project.name).closest('article')!
      for (const tag of project.tags) {
        expect(within(card).getByText(tag)).toBeInTheDocument()
      }
    }
  })

  // Several projects are infrastructure with nowhere to visit, so Visit is only
  // there when there is a live site.
  it('offers Visit only when the project has a live url', () => {
    render(<Portfolio />)

    for (const project of projects) {
      const card = screen.getByText(project.name).closest('article')!
      const visit = within(card).queryByRole('link', { name: `Visit ${project.name}` })
      if (project.url) {
        expect(visit).toHaveAttribute('href', project.url)
        expect(visit).toHaveAttribute('rel', expect.stringContaining('noopener'))
      } else {
        expect(visit).toBeNull()
      }
    }
  })
})

describe('Portfolio grouping', () => {
  it('renders every category with its heading and description', () => {
    render(<Portfolio />)

    for (const category of categories) {
      expect(screen.getByRole('heading', { name: category.label })).toBeInTheDocument()
      expect(screen.getByText(category.blurb)).toBeInTheDocument()
    }
  })

  // The failure worth catching: a filter predicate that puts every project in
  // the first group. Every card still renders and every heading still appears,
  // so the page looks right and only the grouping is wrong.
  it('puts each project inside its own category section', () => {
    render(<Portfolio />)

    for (const category of categories) {
      const section = screen.getByRole('heading', { name: category.label }).closest('section')!
      const expected = projects.filter((p) => p.category === category.id)

      expect(within(section).getAllByRole('article')).toHaveLength(expected.length)
      for (const project of expected) {
        expect(within(section).getByText(project.name)).toBeInTheDocument()
      }
    }
  })

  // This sentence was true while the mirrors were being set up and quietly
  // stopped being true once they were. Asserting its absence is cheap.
  it('no longer promises more projects are coming', () => {
    const { container } = render(<Portfolio />)

    expect(container.textContent).not.toMatch(/public snapshots go up/i)
  })
})
