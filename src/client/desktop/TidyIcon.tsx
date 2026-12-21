import React from 'react'
import { IconBase } from 'react-icons'

/**
 * Windows side by side while Tidy is on, one lying over another while it is off:
 * the outline alone tells the two apart, with no colour to go by.
 */
const TidyIcon: React.FC<{ on: boolean }> = ({ on }) => (
  <IconBase attr={{ viewBox: '0 0 16 16' }} size={16} aria-hidden="true">
    {on ? (
      <path d="M2.5 2h4A1.5 1.5 0 0 1 8 3.5v9A1.5 1.5 0 0 1 6.5 14h-4A1.5 1.5 0 0 1 1 12.5v-9A1.5 1.5 0 0 1 2.5 2zM11 2h2.5A1.5 1.5 0 0 1 15 3.5v2A1.5 1.5 0 0 1 13.5 7H11A1.5 1.5 0 0 1 9.5 5.5v-2A1.5 1.5 0 0 1 11 2zM11 8.5h2.5A1.5 1.5 0 0 1 15 10v2.5a1.5 1.5 0 0 1-1.5 1.5H11a1.5 1.5 0 0 1-1.5-1.5V10A1.5 1.5 0 0 1 11 8.5z" />
    ) : (
      <path d="M2.5 1.5h6A1.5 1.5 0 0 1 10 3v2H7A2.5 2.5 0 0 0 4.5 7.5v3h-2A1.5 1.5 0 0 1 1 9V3a1.5 1.5 0 0 1 1.5-1.5zM7.5 6.5h6A1.5 1.5 0 0 1 15 8v5a1.5 1.5 0 0 1-1.5 1.5h-6A1.5 1.5 0 0 1 6 13V8a1.5 1.5 0 0 1 1.5-1.5z" />
    )}
  </IconBase>
)

export default TidyIcon
