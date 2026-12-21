import React, { useId } from 'react'
import type { ArtId } from '../content/projects'

/**
 * Drawn art for a project card, in the style of the plan's option A: small
 * line-and-flat-colour drawings that play out as the Selected work window
 * scrolls, and once when their project is picked in Projects. They are also drawn in
 * Games, which never drives --p, so there they hold the middle of their movement.
 * Where something drives --p (0 to 1) on the svg, the shapes below move with it: the
 * globe turns, the snake grows, the cluster passes packets. With reduced motion nothing
 * drives --p and every drawing holds the middle of its movement.
 *
 * Colours are --a1..--a4 from desktop.css: card ground, teal accent, orange
 * accent and a faint outline, with a light and a dark set.
 */
const p = (scale: number) => `calc(var(--p, 0.5) * ${scale}px)`

/** Its clip is named per copy: a shared id breaks when the first copy's window is minimized. */
const Globe: React.FC = () => {
  const clip = useId()
  return (
    <>
      <clipPath id={clip}>
        <circle cx="100" cy="70" r="54" />
      </clipPath>
      <circle className="a1f" cx="100" cy="70" r="54" />
      <g clipPath={`url(#${clip})`}>
        <g style={{ transform: `translateX(${p(-130)})` }}>
          <path
            className="a4f"
            d="M40 40q12-10 26-4t10 16-14 12-22-6zM88 30q14-6 22 4t-2 18-20-2zM120 64q18-6 26 6t-6 22-22-8zM170 90q14-4 20 8t-10 14-12-10zM196 30q14-8 26 0t4 18-18 6-14-10zM236 70q18-4 24 10t-8 20-20-8zM280 36q12-6 20 4t-4 14-14-6z"
          />
          <path
            className="a3f"
            d="M70 80q16-4 22 8t-6 20-18-6-4-16zM150 34q12-4 18 6t-8 14-12-8z"
          />
          <path
            className="a2s nof"
            d="M84 92C112 82 132 60 158 44"
            strokeWidth="2"
            strokeDasharray="4 4"
          />
          <path className="a2f a2s" d="M158 44V26l10 4-10 4" />
        </g>
      </g>
      <g className="nof a4s">
        <ellipse cx="100" cy="70" rx="22" ry="54" />
        <ellipse cx="100" cy="70" rx="44" ry="54" />
        <path d="M46 70h108M54 44h92M54 96h92" />
        <circle cx="100" cy="70" r="54" strokeWidth="1.5" />
      </g>
    </>
  )
}

const snake = (
  <>
    <rect className="a1f a4s" x="34" y="10" width="132" height="84" rx="6" />
    <path
      className="a4s"
      d="M46 22h108M46 34h108M46 46h108M46 58h108M46 70h108M46 82h108"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeDasharray="0 12"
    />
    <path
      className="a3s nof"
      d="M46 82h36V58h24v24h24V34H70V22h84"
      strokeWidth="7"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray="64 600"
      style={{ strokeDashoffset: p(-210) }}
    />
    <circle className="a2f" cx="142" cy="58" r="4" />
    <g className="a1f a4s">
      {[47, 73, 99, 125, 151].map((x) => (
        <rect key={x} x={x} y="104" width="16" height="28" rx="3" />
      ))}
    </g>
    <path
      className="a2s nof"
      strokeWidth="1.6"
      d="M55 124v-12m-3 3 3-3 3 3M81 124v-12m-3 3 3-3 3 3M103 118h10m-3-3 3 3-3 3M133 124v-12m-3 3 3-3 3 3M163 118h-10m3-3-3 3 3 3"
    />
  </>
)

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

const slug = (
  <>
    <rect className="a1f a4s" x="14" y="14" width="172" height="112" rx="6" />
    <path className="a4s" d="M14 100h172" />
    <g className="a4f">
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <rect key={i} x={22 + i * 22} y="108" width="10" height="4" />
      ))}
    </g>
    <g style={{ transform: `translateX(${p(80)})` }}>
      <rect className="a4f" x="14" y="92" width={40} height="3" />
      <path className="a2f" d="M34 98h12v-6h12v-6h30v6h12v12H34z" />
      <rect className="a2f" x="76" y="70" width="4" height="12" />
      <rect className="a2f" x="84" y="72" width="4" height="10" />
      <rect className="a1f a4s" x="74" y="64" width="8" height="8" />
      <rect className="a1f a4s" x="82" y="66" width="8" height="8" />
    </g>
    <g className="a3f" style={{ transform: `translateY(${p(14)})` }}>
      <rect x="152" y="28" width="4" height="4" />
      <rect x="160" y="34" width="4" height="4" />
      <rect x="154" y="42" width="4" height="4" />
    </g>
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

const art: Record<ArtId, React.ReactNode> = {
  globe: <Globe />,
  snake,
  cluster: hub,
  house,
  slug,
  wedding,
}

/** Decorative: the card's heading and text already name the project. */
const ProjectArt: React.FC<{ id: ArtId }> = ({ id }) => (
  <svg className="jw-art" viewBox="0 0 200 140" aria-hidden="true" data-fx-art>
    {art[id]}
  </svg>
)

export default ProjectArt
