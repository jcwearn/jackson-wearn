const STRIPS = 64
const SAMPLES = 20

const clamp = (n: number) => Math.min(Math.max(n, 0), 1)
const smooth = (n: number) => clamp(n) * clamp(n) * (3 - 2 * clamp(n))

type Target = { x: number; y: number; w: number }

/**
 * Transform of one horizontal slice of the window at animation progress s
 * (0 open, 1 landed in the dock). The bottom of the window narrows to the icon
 * first and leads into it, the top follows, so the window bends like a funnel.
 */
export const sliceAt = (
  box: { left: number; top: number; width: number; height: number },
  target: Target,
  u: number,
  s: number,
) => {
  const W = Math.max(box.width, 1)
  const H = Math.max(box.height, 1)
  const cx = box.left + W / 2
  const bottom = box.top + H
  const sMin = Math.min(Math.max(target.w / W, 0.08), 0.5)
  const pinch = smooth(s / 0.55)
  const squash = smooth((s - 0.5) / 0.5)
  const yBottom = bottom + (target.y - bottom) * smooth(s / 0.85)
  const yTop = box.top + (target.y - box.top) * smooth((s - 0.1) / 0.9)
  const centreY = yTop + u * (yBottom - yTop)
  const scaleY = Math.max((yBottom - yTop) / H, 0.002)
  const scaleX = (1 - (1 - sMin) * pinch * Math.pow(u, 1.8)) * (1 - 0.9 * squash)
  const along = smooth((s * (1 + u * 0.45) - 0.1) / 0.9)
  return {
    x: (target.x - cx) * along,
    y: centreY - (box.top + u * H),
    scaleX,
    scaleY,
  }
}

/**
 * Plays the genie over a window by cutting copies of it into thin horizontal
 * strips, each moved and squeezed on its own, which is what bends the contents
 * (a single clip or transform can only cut or scale them). Returns a function
 * that removes the strips, and calls done when the last one has landed.
 */
export const playGenie = (
  el: HTMLElement,
  box: DOMRect,
  target: Target,
  reverse: boolean,
  duration: number,
  done: () => void,
) => {
  const parent = el.parentElement
  const strips: HTMLElement[] = []
  const clear = () => strips.forEach((s) => s.remove())
  if (!parent) return clear
  const liveFields = el.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input, textarea')
  const H = Math.max(box.height, 1)
  const run = el.animate([{ opacity: 0 }, { opacity: 0 }], {
    duration,
    fill: reverse ? 'none' : 'forwards',
  })
  for (let i = 0; i < STRIPS; i++) {
    const copy = el.cloneNode(true) as HTMLElement
    copy.removeAttribute('hidden')
    copy.setAttribute('aria-hidden', 'true')
    copy.setAttribute('inert', '')
    copy.dataset.genie = ''
    copy.style.pointerEvents = 'none'
    copy.style.transition = 'none'
    copy.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'))
    copy
      .querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input, textarea')
      .forEach((field, n) => {
        if (liveFields[n]) field.value = liveFields[n].value
      })
    const top = (i * H) / STRIPS
    const bottom = ((i + 1) * H) / STRIPS
    // Strips overlap by half a pixel so no seam shows; the first and last
    // reach past the window so its shadow is kept.
    const cutTop = i === 0 ? -40 : top - 0.5
    const cutBottom = i === STRIPS - 1 ? -40 : H - bottom - 0.5
    copy.style.clipPath = `inset(${cutTop}px -40px ${cutBottom}px -40px)`
    const u = (i + 0.5) / STRIPS
    const originY = u * H
    const frames: Keyframe[] = []
    for (let k = 0; k <= SAMPLES; k++) {
      const s = k / SAMPLES
      const t = sliceAt(box, target, u, reverse ? 1 - s : s)
      frames.push({
        offset: s,
        transformOrigin: `50% ${originY}px`,
        transform: `translate(${t.x}px, ${t.y}px) scale(${t.scaleX}, ${t.scaleY})`,
        opacity: (reverse ? s === 0 : s === 1) ? 0 : 1,
      })
    }
    parent.appendChild(copy)
    strips.push(copy)
    copy.animate(frames, {
      duration,
      easing: reverse ? 'cubic-bezier(0.25, 0.55, 0.5, 1)' : 'cubic-bezier(0.45, 0, 0.7, 0.6)',
      fill: 'both',
    })
  }
  run.onfinish = () => {
    clear()
    done()
  }
  return () => {
    run.cancel()
    clear()
  }
}
