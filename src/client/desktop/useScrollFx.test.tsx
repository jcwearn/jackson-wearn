import { render } from '@testing-library/react'
import { useRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useScrollFx } from './useScrollFx'

afterEach(() => vi.unstubAllGlobals())

const Probe = () => {
  const ref = useRef<HTMLDivElement>(null)
  useScrollFx(ref)
  return (
    <div ref={ref} data-testid="scroller">
      <div data-fx-card>
        <img data-fx-picture alt="" />
      </div>
    </div>
  )
}

const prefersReducedMotion = (reduce: boolean) =>
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: reduce && query.includes('reduce'),
    media: query,
  }))

describe('scroll effects', () => {
  it('turns the motion on for visitors who have not asked to reduce it', () => {
    prefersReducedMotion(false)

    const { getByTestId } = render(<Probe />)

    expect(getByTestId('scroller')).toHaveAttribute('data-motion')
  })

  // The stylesheet only animates under data-motion, so without it the cards
  // stay where they are and the pictures stay still.
  it('leaves everything still when the visitor asks for reduced motion', () => {
    prefersReducedMotion(true)

    const { getByTestId, container } = render(<Probe />)

    expect(getByTestId('scroller')).not.toHaveAttribute('data-motion')
    expect(container.querySelector('[data-fx-card]')).not.toHaveAttribute('data-in')
    expect(
      container.querySelector<HTMLElement>('[data-fx-picture]')!.style.getPropertyValue('--drift'),
    ).toBe('')
  })
})
