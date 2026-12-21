// The wallpaper's contour lines. Each "hill" is a set of nested rings whose
// radius wobbles with a few sine terms, so the rings look hand-drawn but come
// out the same on every load: there is no randomness, only the constants below.

type Hill = { cx: number; cy: number; r: number; rings: number; seed: number }

const hills: Hill[] = [
  { cx: 220, cy: 640, r: 340, rings: 13, seed: 1.3 },
  { cx: 1180, cy: 230, r: 300, rings: 11, seed: 4.1 },
  { cx: 760, cy: 760, r: 240, rings: 9, seed: 2.2 },
  { cx: 80, cy: 90, r: 190, rings: 7, seed: 5.6 },
]

export const TOPO_SIZE = { w: 1440, h: 900 }

function ring(h: Hill, index: number): string {
  const radius = (h.r * (index + 1)) / h.rings
  const steps = 72
  const points: string[] = []
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2
    const wobble =
      1 +
      0.1 * Math.sin(3 * a + h.seed + index * 0.35) +
      0.06 * Math.sin(5 * a + h.seed * 2 - index * 0.2) +
      0.04 * Math.sin(2 * a + h.seed * 3)
    const r = radius * wobble
    points.push(
      `${(h.cx + Math.cos(a) * r * 1.25).toFixed(1)} ${(h.cy + Math.sin(a) * r).toFixed(1)}`,
    )
  }
  return `M${points.join('L')}Z`
}

export const contours: string[] = hills.flatMap((h) =>
  Array.from({ length: h.rings }, (_, i) => ring(h, i)),
)
