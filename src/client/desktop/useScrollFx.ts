import { useEffect, type RefObject } from 'react'

/**
 * Cards inside a scrolling window rise in as they enter view, and each card's
 * drawing plays out as the window scrolls (--p runs from 0 to 1 as the card crosses the window).
 *
 * Done with scroll listeners rather than CSS scroll-driven animations because
 * the scroller is an element inside a draggable window, and a listener behaves
 * the same in Chrome, Safari and Firefox. Visitors who ask for reduced motion
 * get every card in place and every drawing still: the `data-motion` marker is
 * never set, and the stylesheet only animates under it.
 */
export function useScrollFx(scroller: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = scroller.current
    if (!root || typeof matchMedia !== 'function') return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return

    root.setAttribute('data-motion', '')
    const cards = [...root.querySelectorAll<HTMLElement>('[data-fx-card]')]
    let frame = 0

    const run = () => {
      frame = 0
      const area = root.getBoundingClientRect()
      for (const card of cards) {
        const box = card.getBoundingClientRect()
        if (box.top < area.bottom - 40) card.dataset.in = ''
        const art = card.querySelector<HTMLElement>('[data-fx-art]')
        if (!art) continue
        // 0 as the card enters at the bottom of the window, 1 as it leaves at the top.
        const progress = (area.bottom - box.top) / (area.height + box.height)
        art.style.setProperty('--p', Math.max(0, Math.min(1, progress)).toFixed(3))
      }
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(run)
    }

    run()
    // A window being resized or restored from the dock shows cards that no
    // scroll event will ever reveal.
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : null
    observer?.observe(root)
    root.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      root.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      observer?.disconnect()
      cancelAnimationFrame(frame)
      root.removeAttribute('data-motion')
    }
  }, [scroller])
}
