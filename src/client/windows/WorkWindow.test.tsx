import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import App from '../App'
import { projects } from '../content/projects'

const featured = projects.filter((p) => p.featured)

describe('Selected work', () => {
  // The home page opens About alone, so Selected work is opened from the dock.
  const renderWork = () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    )
    fireEvent.click(
      within(screen.getByRole('contentinfo')).getByRole('button', { name: 'Selected work' }),
    )
  }

  it('lists the featured projects and no others', () => {
    renderWork()
    const work = within(screen.getByRole('region', { name: 'Selected work' }))

    expect(work.getAllByRole('article')).toHaveLength(featured.length)
    for (const project of projects) {
      const heading = work.queryByRole('heading', { name: project.name })
      expect(heading !== null).toBe(!!project.featured)
    }
  })

  it('keeps tags, Visit and Source on every card', () => {
    renderWork()
    const work = within(screen.getByRole('region', { name: 'Selected work' }))

    for (const project of featured) {
      const card = within(work.getByRole('heading', { name: project.name }).closest('article')!)
      for (const tag of project.tags) expect(card.getByText(tag)).toBeInTheDocument()
      expect(card.getByRole('link', { name: 'Source' })).toHaveAttribute('href', project.source)
      if (project.url) {
        expect(card.getByRole('link', { name: `Visit ${project.name}` })).toHaveAttribute(
          'href',
          project.url,
        )
      }
    }
  })

  // The ask: drawn art in place of screenshots of the live sites.
  it('draws each card and shows no photographs', () => {
    renderWork()
    const work = within(screen.getByRole('region', { name: 'Selected work' }))

    for (const project of featured) {
      const card = work.getByRole('heading', { name: project.name }).closest('article')!
      expect(card.querySelector('svg[data-fx-art]') !== null).toBe(!!project.art)
      expect(within(card as HTMLElement).queryByRole('img')).toBeNull()
    }
  })

  it('leads with backend and infrastructure work', () => {
    renderWork()
    const work = within(screen.getByRole('region', { name: 'Selected work' }))

    for (const name of ['k3s-cluster', 'homeassistant-config']) {
      expect(work.getByRole('heading', { name })).toBeInTheDocument()
    }
    expect(work.queryByRole('heading', { name: 'Slug Zone' })).toBeNull()
    expect(work.getAllByRole('heading', { level: 3 })[0]).toHaveTextContent('k3s-cluster')
  })
})
