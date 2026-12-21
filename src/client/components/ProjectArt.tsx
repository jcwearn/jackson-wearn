import React from 'react'
import type { Project } from '../content/projects'

type Art = NonNullable<Project['art']>

// Drawn in code so a featured project needs no image asset. currentColor and
// the two accent vars keep each drawing right in both themes.
const drawings: Record<Art, React.ReactNode> = {
  borderline: (
    <>
      <circle cx="160" cy="100" r="78" fill="none" stroke="currentColor" strokeOpacity=".35" />
      <ellipse
        cx="160"
        cy="100"
        rx="78"
        ry="30"
        fill="none"
        stroke="currentColor"
        strokeOpacity=".25"
      />
      <ellipse
        cx="160"
        cy="100"
        rx="30"
        ry="78"
        fill="none"
        stroke="currentColor"
        strokeOpacity=".25"
      />
      <path
        d="M96 122 Q130 70 170 96 T236 70"
        fill="none"
        stroke="var(--art-accent)"
        strokeWidth="3"
        strokeDasharray="6 5"
      />
      <line x1="236" y1="70" x2="236" y2="36" stroke="currentColor" strokeWidth="2" />
      <path d="M236 36 l22 8 -22 8z" fill="var(--art-accent)" />
    </>
  ),
  hivemind: (
    <>
      {[0, 1, 2, 3].flatMap((r) =>
        [0, 1, 2, 3, 4].map((c) => {
          const x = 70 + c * 46 + (r % 2) * 23
          const y = 34 + r * 40
          return (
            <polygon
              key={`${r}-${c}`}
              points={`${x},${y - 20} ${x + 18},${y - 10} ${x + 18},${y + 10} ${x},${y + 20} ${x - 18},${y + 10} ${x - 18},${y - 10}`}
              fill={r === 1 && c > 0 && c < 4 ? 'var(--art-accent)' : 'none'}
              fillOpacity=".7"
              stroke="currentColor"
              strokeOpacity=".4"
            />
          )
        }),
      )}
    </>
  ),
  clock: (
    <>
      {[0, 1, 2].map((i) => {
        const cx = 70 + i * 90
        const a = [30, 110, 200][i]!
        const rad = (a * Math.PI) / 180
        return (
          <g key={i}>
            <circle
              cx={cx}
              cy="100"
              r="40"
              fill="none"
              stroke="currentColor"
              strokeOpacity=".4"
              strokeWidth="2"
            />
            <line
              x1={cx}
              y1="100"
              x2={cx}
              y2="72"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <line
              x1={cx}
              y1="100"
              x2={cx + Math.sin(rad) * 28}
              y2={100 - Math.cos(rad) * 28}
              stroke="var(--art-accent)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </g>
        )
      })}
    </>
  ),
}

const ProjectArt: React.FC<{ art: Art }> = ({ art }) => (
  <svg
    viewBox="0 0 320 200"
    aria-hidden="true"
    className="h-full w-full text-gray-700 [--art-accent:var(--color-emerald-600)] dark:text-gray-200 dark:[--art-accent:var(--color-emerald-400)]"
  >
    {drawings[art]}
  </svg>
)

export default ProjectArt
