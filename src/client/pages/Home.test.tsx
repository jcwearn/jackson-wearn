import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { projects } from '../content/projects'
import Home from './Home'

// Intent: option A puts three featured projects with drawn art on the home page
// and links on to the full list, which stays at /portfolio.
describe('Home', () => {
  it('shows each featured project once, linked to its live site', () => {
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>,
    )

    const featured = projects.filter((p) => p.featured)
    expect(featured).toHaveLength(3)
    const section = screen.getByRole('region', { name: 'Selected work' })
    for (const project of featured) {
      expect(within(section).getByRole('link', { name: project.name })).toHaveAttribute(
        'href',
        project.url,
      )
    }
    expect(within(section).getAllByRole('article')).toHaveLength(featured.length)
  })

  it('links to the full project list with the real count', () => {
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('link', { name: `See all ${projects.length} projects` }),
    ).toHaveAttribute('href', '/portfolio')
  })
})
