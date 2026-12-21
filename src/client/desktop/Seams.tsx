import React, { useRef } from 'react'
import { useDesktop } from './desktopContext'
import { type Column, type Edge, type Seam, edges, seams } from './tiling'

/** How far a handle reaches over the borders beside it, so the border itself can be dragged. */
const REACH = 4

/**
 * The gaps between arranged windows and their free edges, as things to drag. Pointer
 * only: from the keyboard, Shift with arrows on a title bar does the same.
 */
const Seams: React.FC = () => {
  const d = useDesktop()
  const drag = useRef<{ from: Column[]; x: number; y: number; moved: boolean } | null>(null)
  const { tidy, columns, bounds, windows } = d.state
  // A full-screen window lies over the arrangement.
  if (!tidy || d.peek || windows.some((w) => !w.minimized && w.mode === 'full')) return null

  const handle = (key: string, kind: Seam['kind'] | Edge['kind'], rect: Seam['rect']) => {
    const across = kind === 'col' || kind === 'right'
    const far = kind === 'col' || kind === 'row' ? REACH * 2 : REACH
    return {
      key,
      className: `jw-seam jw-seam-${across ? 'col' : 'row'}`,
      'data-seam': kind,
      'aria-hidden': true,
      style: across
        ? { left: rect.x - REACH, top: rect.y, width: rect.w + far, height: rect.h }
        : { left: rect.x, top: rect.y - REACH, width: rect.w, height: rect.h + far },
      onPointerDown: (e: React.PointerEvent) => {
        if (e.button !== 0) return
        // Safari would otherwise select the windows' text as the pointer crosses it.
        e.preventDefault()
        drag.current = { from: columns, x: e.clientX, y: e.clientY, moved: false }
        e.currentTarget.setPointerCapture?.(e.pointerId)
      },
    }
  }
  const track = (move: (from: Column[], dx: number, dy: number) => void) => ({
    onPointerMove: (e: React.PointerEvent) => {
      const s = drag.current
      if (!s) return
      // A release can go missing.
      if (e.buttons === 0) return end()
      s.moved = true
      move(s.from, e.clientX - s.x, e.clientY - s.y)
    },
    onPointerUp: end,
    onPointerCancel: end,
  })
  const end = () => {
    if (drag.current?.moved) d.settle()
    drag.current = null
  }

  return (
    <>
      {seams(columns, bounds).map((seam) => {
        const { key, ...props } = handle(
          `${seam.kind}-${seam.col}-${seam.item}`,
          seam.kind,
          seam.rect,
        )
        const move = track((from, dx, dy) => d.dragSeam(from, seam, seam.kind === 'col' ? dx : dy))
        return <div key={key} {...props} {...move} />
      })}
      {edges(columns, bounds).map((edge) => {
        const { key, ...props } = handle(`${edge.kind}-${edge.id}`, edge.kind, edge.rect)
        const move = track((from, dx, dy) =>
          d.resizeTile(
            from,
            edge.id,
            edge.kind === 'right' ? dx : 0,
            edge.kind === 'right' ? 0 : dy,
          ),
        )
        return <div key={key} {...props} {...move} />
      })}
    </>
  )
}

export default Seams
