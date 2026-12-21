import React from 'react'
import { TOPO_SIZE, contours } from './topo'

/**
 * Topographic lines and the JW monogram, in two layers that the desktop shifts
 * by different amounts as the pointer moves (see --px and --py in the
 * stylesheet). Both are decoration; the h1 carries the name.
 */
const Wallpaper: React.FC = () => (
  <div className="jw-wallpaper" aria-hidden="true">
    <svg
      className="jw-topo"
      viewBox={`0 0 ${TOPO_SIZE.w} ${TOPO_SIZE.h}`}
      preserveAspectRatio="xMidYMid slice"
    >
      {contours.map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
    <div className="jw-monogram">JW</div>
  </div>
)

export default Wallpaper
