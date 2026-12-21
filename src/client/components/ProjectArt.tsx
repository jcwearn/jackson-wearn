import React, { useEffect, useRef } from 'react'
import type { Project } from '../content/projects'

type Art = NonNullable<Project['art']>

/*
 * Drawn in code so a featured project needs no image asset. The shapes move
 * with --p, which runs from 0 as the card enters the viewport to 1 as it
 * leaves; with reduced motion it is never set and each drawing holds the middle
 * of its movement. Colours are --a1..--a4 from index.css.
 */
const p = (scale: number) => `calc(var(--p, 0.5) * ${scale}px)`

const hub = (
  <>
    <path
      className="a4s"
      strokeWidth="1.5"
      strokeDasharray="3 4"
      d="M100 70L40 31M100 70L160 31M100 70L40 109M100 70L160 109"
    />
    <g className="a1f a4s">
      <rect x="16" y="18" width="48" height="26" rx="6" />
      <rect x="136" y="18" width="48" height="26" rx="6" />
      <rect x="16" y="96" width="48" height="26" rx="6" />
      <rect x="136" y="96" width="48" height="26" rx="6" />
    </g>
    <g className="a2f">
      <circle cx="26" cy="31" r="3" />
      <circle cx="146" cy="31" r="3" />
      <circle cx="26" cy="109" r="3" />
      <circle className="a3f" cx="146" cy="109" r="3" />
    </g>
    <path
      className="a4s"
      strokeWidth="3"
      strokeLinecap="round"
      d="M33 31h22M153 31h22M33 109h22M153 109h22"
    />
    <rect className="a3f" x="74" y="52" width="52" height="36" rx="8" />
    <circle className="a1s nof" cx="92" cy="70" r="6" strokeWidth="3" />
    <path className="a1s" strokeWidth="3" d="M98 70h16v6M108 70v5" />
    <g className="a2f">
      <circle
        r="3.5"
        style={{ transform: `translate(calc(100px - ${p(60)}), calc(70px - ${p(39)}))` }}
      />
      <circle
        r="3.5"
        style={{ transform: `translate(calc(40px + ${p(60)}), calc(109px - ${p(39)}))` }}
      />
      <circle
        r="3.5"
        style={{ transform: `translate(calc(100px + ${p(60)}), calc(70px + ${p(39)}))` }}
      />
    </g>
  </>
)

const house = (
  <>
    <circle
      className="a3f"
      r="9"
      style={{ transform: `translate(calc(30px + ${p(130)}), calc(40px - ${p(10)}))` }}
    />
    <path className="a1f a4s" d="M56 124V70l44-34 44 34v54z" />
    <path className="a3f" d="M92 124V96h16v28z" />
    <rect
      className="a3f a4s"
      x="64"
      y="78"
      width="18"
      height="16"
      rx="2"
      style={{ opacity: 'var(--p, 0.5)' }}
    />
    <rect className="a1f a4s" x="118" y="78" width="18" height="16" rx="2" />
    <path className="a4s nof" strokeWidth="3" strokeLinecap="round" d="M40 124h120" />
    {[
      [28, 96],
      [172, 80],
    ].map(([x, y]) => (
      <g key={x}>
        <circle className="a2f" cx={x} cy={y} r="4" />
        <path
          className="a2s nof"
          strokeWidth="1.6"
          strokeLinecap="round"
          d={`M${x - 9} ${y - 5}q-4 5 0 10M${x + 9} ${y - 5}q4 5 0 10`}
          style={{ opacity: 'var(--p, 0.5)' }}
        />
      </g>
    ))}
  </>
)

const wedding = (
  <>
    <circle
      className="a3f"
      r="12"
      style={{ transform: `translate(calc(150px - ${p(60)}), 36px)` }}
    />
    <path className="a1f a4s" d="M62 126V62a38 38 0 0 1 76 0v64z" />
    <path className="a4s nof" d="M72 126V64a28 28 0 0 1 56 0v62" />
    <circle className="a4f" cx="88" cy="84" r="7" />
    <rect className="a4f" x="80" y="92" width="16" height="34" rx="5" />
    <circle className="a3f" cx="112" cy="84" r="7" />
    <path className="a3f" d="M104 126l6-34h4l6 34z" />
    <path
      className="a2f"
      d="M30 60c-5-7-15 0-8 8l8 8 8-8c7-8-3-15-8-8z"
      style={{ transform: `translateY(calc(${p(-40)} + 20px))` }}
    />
    <g style={{ transform: `translateX(calc(${p(-30)} + 15px))` }}>
      <rect className="a1f a4s" x="146" y="86" width="34" height="24" rx="3" />
      <path className="a4s nof" d="M146 88l17 12 17-12" />
      <circle className="a3f" cx="163" cy="100" r="3" />
    </g>
  </>
)

const drawings: Record<Art, React.ReactNode> = { cluster: hub, house, wedding }

/** Decorative: the card's heading and text already name the project. */
const ProjectArt: React.FC<{ art: Art }> = ({ art }) => {
  const ref = useRef<SVGSVGElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0
    const update = () => {
      frame = 0
      const box = el.getBoundingClientRect()
      const progress = (window.innerHeight - box.top) / (window.innerHeight + box.height)
      el.style.setProperty('--p', Math.max(0, Math.min(1, progress)).toFixed(3))
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <svg ref={ref} className="art h-full w-full" viewBox="0 0 200 140" aria-hidden="true">
      {drawings[art]}
    </svg>
  )
}

export default ProjectArt
