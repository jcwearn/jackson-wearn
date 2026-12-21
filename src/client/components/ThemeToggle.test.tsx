import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import App from '../App'

const renderApp = () =>
  render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  )

describe('theme toggle', () => {
  it('names the theme it switches to and reports the dark state', () => {
    document.documentElement.classList.add('dark')
    renderApp()

    const toggle = screen.getByRole('button', { name: 'Switch to light theme' })
    expect(toggle).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(toggle)

    const back = screen.getByRole('button', { name: 'Switch to dark theme' })
    expect(back).toHaveAttribute('aria-pressed', 'false')
    expect(document.documentElement).not.toHaveClass('dark')
  })

  // The ask: a hover label like the dock's on the light/dark button too.
  it('shows the theme it switches to in a hover label', () => {
    document.documentElement.classList.add('dark')
    renderApp()

    const toggle = screen.getByRole('button', { name: 'Switch to light theme' })
    expect(toggle).toHaveAttribute('data-tip', 'Switch to light theme')

    fireEvent.click(toggle)

    expect(toggle).toHaveAttribute('data-tip', 'Switch to dark theme')
  })
})
