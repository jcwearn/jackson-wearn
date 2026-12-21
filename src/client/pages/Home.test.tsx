import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { projects } from '../content/projects'
import Home from './Home'

// Intent: the home page's Selected work shows the same three projects as the
// desktop prototype's, in its order, and links on to the full list.
describe('Home', () => {
  it('shows the three selected projects, each with its source', () => {
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>,
    )

    const section = screen.getByRole('region', { name: 'Selected work' })
    const cards = within(section).getAllByRole('article')
    expect(cards.map((c) => within(c).getByRole('heading').textContent)).toEqual([
      'k3s-cluster',
      'Anupama & Jackson',
      'homeassistant-config',
    ])
    expect(
      within(section)
        .getAllByRole('link', { name: 'Source' })
        .map((a) => a.getAttribute('href')),
    ).toEqual([
      'https://github.com/jcwearn/k3s-cluster-public',
      'https://github.com/jcwearn/anupamaandjackson-public',
      'https://github.com/jcwearn/homeassistant-config-public',
    ])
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
