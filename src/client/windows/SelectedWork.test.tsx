import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import App from '../App'
import { projects } from '../content/projects'

const featured = projects.filter((p) => p.featured)

describe('Selected work', () => {
  // On arrival the Projects window is narrowed to selected work.
  const renderWork = () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    )
    return within(screen.getByRole('region', { name: 'Projects' }))
  }
  type Window = ReturnType<typeof renderWork>
  const rowName = (p: { name: string }) => `${p.name}, selected work`
  const pick = (work: Window, p: { name: string }) =>
    fireEvent.click(work.getByRole('treeitem', { name: rowName(p) }))
  const preview = (work: Window) => within(work.getByRole('region', { name: 'Preview' }))

  it('lists the featured projects and no others', () => {
    const work = renderWork()

    expect(work.getAllByRole('treeitem').map((r) => r.getAttribute('aria-label'))).toHaveLength(
      featured.length,
    )
    for (const project of projects) {
      const row = work.queryByRole('treeitem', { name: rowName(project) })
      expect(row !== null).toBe(!!project.featured)
    }
  })

  it('keeps tags, Visit and Source on every one', () => {
    const work = renderWork()

    for (const project of featured) {
      pick(work, project)
      const shown = preview(work)
      for (const tag of project.tags) expect(shown.getByText(tag)).toBeInTheDocument()
      expect(shown.getByRole('link', { name: 'Source' })).toHaveAttribute('href', project.source)
      if (project.url) {
        expect(shown.getByRole('link', { name: `Visit ${project.name}` })).toHaveAttribute(
          'href',
          project.url,
        )
      }
    }
  })

  // The ask: drawn art in place of screenshots of the live sites.
  it('draws each one and shows no photographs', () => {
    const work = renderWork()

    for (const project of featured) {
      pick(work, project)
      const panel = work.getByRole('region', { name: 'Preview' })
      expect(panel.querySelector('svg[data-fx-art]') !== null).toBe(!!project.art)
      expect(within(panel).queryByRole('img')).toBeNull()
    }
  })

  it('leads with backend and infrastructure work', () => {
    const work = renderWork()

    for (const name of ['k3s-cluster', 'homeassistant-config']) {
      expect(work.getByRole('treeitem', { name: rowName({ name }) })).toBeInTheDocument()
    }
    expect(work.queryByRole('treeitem', { name: /Slug Zone/ })).toBeNull()
    expect(work.getAllByRole('treeitem')[0]).toHaveAccessibleName(rowName({ name: 'k3s-cluster' }))
  })
})
