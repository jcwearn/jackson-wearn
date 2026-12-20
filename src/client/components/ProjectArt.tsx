import React from 'react'
import type { ArtId } from '../content/projects'

/**
 * Drawn art for a project card. Each picture is a few layers; while the Selected
 * work window scrolls, the layers slide by different amounts (their --depth
 * times the scroller's --drift), which is what makes it read as parallax. The
 * drawings use the desktop's palette, so they follow the theme.
 */
const Layer: React.FC<{ depth: number; children: React.ReactNode }> = ({ depth, children }) => (
  <g className="jw-art-layer" style={{ '--depth': depth } as React.CSSProperties}>
    {children}
  </g>
)

const art: Record<ArtId, React.ReactNode> = {
  wedding: (
    <>
      <Layer depth={0.8}>
        <circle className="a-fill-accent" cx="300" cy="62" r="34" />
        <path className="a-line" d="M20 150 q40 -30 80 0 t80 0 t80 0 t80 0 t80 0" />
      </Layer>
      <Layer depth={0.2}>
        <path className="a-fill-win a-line" d="M130 200 V100 a70 70 0 0 1 140 0 V200 Z" />
        <path className="a-line" d="M150 200 V104 a50 50 0 0 1 100 0 V200" />
      </Layer>
      <Layer depth={-0.4}>
        <circle className="a-fill-ink" cx="182" cy="128" r="12" />
        <rect className="a-fill-ink" x="168" y="142" width="28" height="58" rx="8" />
        <circle className="a-fill-pink" cx="218" cy="128" r="12" />
        <path className="a-fill-pink" d="M204 200 l10 -58 h8 l10 58 Z" />
      </Layer>
      <Layer depth={-1}>
        <path
          className="a-fill-pink"
          d="M78 52 c-8 -12 -26 0 -14 14 l14 14 l14 -14 c12 -14 -6 -26 -14 -14Z"
        />
        <rect className="a-fill-win a-line" x="318" y="132" width="52" height="36" rx="3" />
        <path className="a-line" d="M318 134 l26 18 l26 -18" />
        <circle className="a-fill-pink" cx="344" cy="152" r="5" />
      </Layer>
    </>
  ),
  cluster: (
    <>
      <Layer depth={0.7}>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <circle key={i} className="a-fill-line" cx={36 + i * 48} cy={28 + (i % 3) * 14} r="3" />
        ))}
      </Layer>
      <Layer depth={0.2}>
        <path className="a-line" d="M100 120 H300 M200 120 V70 M100 120 V170 M300 120 V170" />
      </Layer>
      <Layer depth={-0.4}>
        {[100, 200, 300].map((x, i) => (
          <g key={x}>
            <rect
              className="a-fill-win a-line"
              x={x - 42}
              y={i === 1 ? 44 : 150}
              width="84"
              height="44"
              rx="6"
            />
            <circle className="a-fill-accent" cx={x - 28} cy={i === 1 ? 66 : 172} r="4" />
            <rect
              className="a-fill-line"
              x={x - 16}
              y={i === 1 ? 62 : 168}
              width="46"
              height="8"
              rx="3"
            />
          </g>
        ))}
      </Layer>
      <Layer depth={-1}>
        {[
          [60, 96],
          [340, 100],
          [250, 30],
        ].map(([x, y]) => (
          <rect
            key={x}
            className="a-fill-accent a-line"
            x={x}
            y={y}
            width="18"
            height="18"
            rx="4"
          />
        ))}
      </Layer>
    </>
  ),
  house: (
    <>
      <Layer depth={0.7}>
        <circle className="a-fill-accent" cx="86" cy="54" r="26" />
        <path className="a-line" d="M250 40 q16 -14 32 0 M258 50 q8 -7 16 0" />
      </Layer>
      <Layer depth={0.1}>
        <path className="a-fill-win a-line" d="M110 200 V110 L200 44 L290 110 V200 Z" />
        <path className="a-line" d="M98 116 L200 36 L302 116" />
      </Layer>
      <Layer depth={-0.4}>
        <rect className="a-fill-line" x="186" y="144" width="28" height="56" rx="3" />
        <rect className="a-fill-accent a-line" x="132" y="124" width="34" height="30" rx="2" />
        <rect className="a-fill-accent a-line" x="234" y="124" width="34" height="30" rx="2" />
        <rect className="a-fill-ink" x="190" y="96" width="20" height="10" rx="2" />
      </Layer>
      <Layer depth={-1}>
        {[
          [62, 120],
          [338, 90],
          [338, 168],
        ].map(([x, y]) => (
          <g key={`${x}${y}`}>
            <circle className="a-fill-accent a-line" cx={x} cy={y} r="8" />
            <path
              className="a-line"
              d={`M${x - 16} ${y - 6} q-6 6 0 12 M${x + 16} ${y - 6} q6 6 0 12`}
            />
          </g>
        ))}
      </Layer>
    </>
  ),
  slug: (
    <>
      <Layer depth={0.8}>
        {[
          [40, 30],
          [120, 70],
          [330, 36],
          [364, 120],
          [260, 90],
        ].map(([x, y]) => (
          <path key={`${x}${y}`} className="a-line" d={`M${x - 6} ${y} h12 M${x} ${y - 6} v12`} />
        ))}
      </Layer>
      <Layer depth={0.2}>
        <path className="a-line" d="M0 176 H400" />
        {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <rect key={i} className="a-fill-line" x={i * 48 + 6} y="182" width="24" height="8" />
        ))}
      </Layer>
      <Layer depth={-0.5}>
        <path className="a-fill-accent" d="M120 168 h24 v-12 h24 v-12 h60 v12 h24 v24 h-132 Z" />
        <rect className="a-fill-accent" x="228" y="120" width="8" height="24" />
        <rect className="a-fill-accent" x="244" y="124" width="8" height="20" />
        <rect className="a-fill-ink" x="226" y="112" width="12" height="12" />
        <rect className="a-fill-ink" x="242" y="116" width="12" height="12" />
        <rect className="a-fill-line" x="48" y="172" width="64" height="4" />
      </Layer>
      <Layer depth={-1}>
        <rect className="a-fill-win a-line" x="306" y="70" width="28" height="38" rx="4" />
        <rect className="a-fill-line" x="310" y="58" width="20" height="12" rx="3" />
        {[0, 1, 2].map((i) => (
          <rect
            key={i}
            className="a-fill-ink"
            x={312 + i * 8}
            y={116 + i * 10}
            width="4"
            height="4"
          />
        ))}
      </Layer>
    </>
  ),
  globe: (
    <>
      <Layer depth={0.6}>
        {[
          [50, 40],
          [350, 60],
          [320, 160],
          [70, 150],
        ].map(([x, y]) => (
          <circle key={`${x}${y}`} className="a-fill-line" cx={x} cy={y} r="2.5" />
        ))}
      </Layer>
      <Layer depth={0}>
        <circle className="a-fill-win a-line" cx="200" cy="108" r="78" />
        <ellipse className="a-line" cx="200" cy="108" rx="34" ry="78" />
        <path className="a-line" d="M122 108 H278 M134 70 H266 M134 146 H266" />
      </Layer>
      <Layer depth={-0.5}>
        <path className="a-fill-accent a-line" d="M160 88 l20 -10 l16 12 l-8 20 l-24 4 Z" />
        <path className="a-fill-pink a-line" d="M214 120 l22 -6 l12 16 l-14 14 l-20 -8 Z" />
      </Layer>
      <Layer depth={-1}>
        <path className="a-line a-dash" d="M190 98 Q206 60 232 122" />
        <path className="a-fill-ink" d="M232 108 v22 M232 108 l16 6 l-16 6" />
      </Layer>
    </>
  ),
  snake: (
    <>
      <Layer depth={0.7}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
          <path key={i} className="a-line" d={`M${i * 44} 0 V220`} />
        ))}
      </Layer>
      <Layer depth={0.1}>
        <rect className="a-fill-win a-line" x="60" y="44" width="280" height="132" rx="8" />
      </Layer>
      <Layer depth={-0.5}>
        {[
          [100, 120],
          [124, 120],
          [148, 120],
          [172, 120],
          [172, 96],
          [196, 96],
          [220, 96],
          [244, 96],
          [244, 72],
        ].map(([x, y], i) => (
          <rect
            key={`${x}${y}`}
            className={i === 8 ? 'a-fill-ink' : 'a-fill-accent'}
            x={x}
            y={y}
            width="20"
            height="20"
            rx="4"
          />
        ))}
        <circle className="a-fill-pink" cx="296" cy="82" r="9" />
      </Layer>
      <Layer depth={-1}>
        {[
          [48, 150],
          [352, 70],
        ].map(([x, y]) => (
          <g key={x}>
            <rect
              className="a-fill-win a-line"
              x={x - 16}
              y={y - 28}
              width="32"
              height="56"
              rx="6"
            />
            <path className="a-fill-ink" d={`M${x - 6} ${y} h12 l-6 -10 Z`} />
          </g>
        ))}
      </Layer>
    </>
  ),
}

/** Decorative: the card's heading and text already name the project. */
const ProjectArt: React.FC<{ id: ArtId }> = ({ id }) => (
  <svg
    className="jw-art"
    viewBox="0 0 400 220"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
    data-fx-art
  >
    {art[id]}
  </svg>
)

export default ProjectArt
