import React, { useRef } from 'react'
import { useDesktop } from './desktopContext'
import { type Column, type Seam, seams } from './tiling'

/**
 * The gaps between arranged windows, as things to drag. Pointer only: from the
 * keyboard, Shift with arrows on a title bar moves the same gaps.
 */
const Seams: React.FC = () => {
  const d = useDesktop()
  const drag = useRef<{ from: Column[]; seam: Seam; at: number } | null>(null)
  const { tidy, columns, bounds } = d.state
  if (!tidy || d.peek) return null

  return seams(columns, bounds).map((seam) => {
    const along = (e: React.PointerEvent) => (seam.kind === 'col' ? e.clientX : e.clientY)
    return (
      <div
        key={`${seam.kind}-${seam.col}-${seam.item}`}
        className={`jw-seam jw-seam-${seam.kind}`}
        data-seam={seam.kind}
        aria-hidden="true"
        style={{ left: seam.rect.x, top: seam.rect.y, width: seam.rect.w, height: seam.rect.h }}
        onPointerDown={(e) => {
          if (e.button !== 0) return
          drag.current = { from: columns, seam, at: along(e) }
          e.currentTarget.setPointerCapture?.(e.pointerId)
        }}
        onPointerMove={(e) => {
          const s = drag.current
          if (s) d.dragSeam(s.from, s.seam, along(e) - s.at)
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      />
    )
  })
}

export default Seams
