import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import ProjectArt from './ProjectArt'

describe('ProjectArt', () => {
  // Bug: with one shared id, the globe in Projects took its clip from the copy
  // in a minimized Games window, which is not drawn, and lost its shape.
  it('clips each globe with its own shape', () => {
    const { container } = render(
      <>
        <ProjectArt id="globe" />
        <ProjectArt id="globe" />
      </>,
    )

    const drawings = [...container.querySelectorAll('svg')]
    expect(drawings).toHaveLength(2)
    for (const drawing of drawings) {
      const clip = drawing.querySelector('clipPath')!.id
      expect(drawing.querySelector('g[clip-path]')).toHaveAttribute('clip-path', `url(#${clip})`)
    }
    expect(new Set(drawings.map((d) => d.querySelector('clipPath')!.id)).size).toBe(2)
  })
})
