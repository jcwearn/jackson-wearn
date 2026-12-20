import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import App from '../App'
import { projects } from '../content/projects'

const featured = projects.filter((p) => p.featured)

describe('Selected work', () => {
  const renderWork = () =>
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    )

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

  it('shows a described picture only where the project has one', () => {
    renderWork()
    const work = within(screen.getByRole('region', { name: 'Selected work' }))

    for (const project of featured) {
      const card = within(work.getByRole('heading', { name: project.name }).closest('article')!)
      if (project.picture) {
        expect(card.getByRole('img', { name: project.picture.alt })).toHaveAttribute(
          'src',
          project.picture.src,
        )
      } else {
        expect(card.queryByRole('img')).toBeNull()
      }
    }
  })
})
