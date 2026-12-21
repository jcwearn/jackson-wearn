import React from 'react'

const stroke = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const

const glyphs: Record<string, React.ReactNode> = {
  about: (
    <>
      <path {...stroke} d="M7 3h7l4 4v14H7z" />
      <path {...stroke} d="M14 3v4h4M10 12h5M10 15.5h5" />
    </>
  ),
  work: (
    <>
      <path {...stroke} d="M7 3h7l4 4v14H7z" />
      <path
        fill="currentColor"
        d="m12.5 10 1 2.2 2.4.3-1.8 1.6.5 2.4-2.1-1.2-2.1 1.2.5-2.4-1.8-1.6 2.4-.3z"
      />
    </>
  ),
  projects: (
    <path
      {...stroke}
      d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"
    />
  ),
  resume: (
    <>
      <path {...stroke} d="M7 3h7l4 4v14H7z" />
      <rect x="9" y="12" width="7" height="4" rx="1" fill="currentColor" />
    </>
  ),
  contact: (
    <>
      <rect {...stroke} x="3" y="6" width="18" height="13" rx="2" />
      <path {...stroke} d="m4 8 8 6 8-6" />
    </>
  ),
  terminal: (
    <>
      <rect {...stroke} x="3" y="5" width="18" height="14" rx="2" />
      <path {...stroke} d="m7 10 3 2.5L7 15M12 15h4" />
    </>
  ),
  browser: (
    <>
      <rect {...stroke} x="3" y="5" width="18" height="14" rx="2" />
      <path {...stroke} d="M3 9h18" />
      <circle {...stroke} cx="12" cy="14" r="2.2" />
    </>
  ),
  trash: (
    <>
      <path {...stroke} d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" />
      <path {...stroke} d="M10.5 11v5M13.5 11v5" />
    </>
  ),
  notfound: (
    <>
      <circle {...stroke} cx="12" cy="12" r="9" />
      <path {...stroke} d="M12 7v6M12 16.5v.5" />
    </>
  ),
  games: (
    <>
      <path
        {...stroke}
        d="M7 8h10a4 4 0 0 1 3.9 4.9l-.8 3.6a2.4 2.4 0 0 1-4.1 1l-1.5-1.8h-5l-1.5 1.8a2.4 2.4 0 0 1-4.1-1l-.8-3.6A4 4 0 0 1 7 8z"
      />
      <path {...stroke} d="M8 11v3M6.5 12.5h3" />
      <circle cx="15.5" cy="11.5" r="1" fill="currentColor" />
      <circle cx="17.5" cy="13.5" r="1" fill="currentColor" />
    </>
  ),
  desktop: (
    <>
      <rect {...stroke} x="3" y="4" width="18" height="12" rx="2" />
      <path {...stroke} d="M9 20h6M12 16v4" />
    </>
  ),
}

/** One drawing per app, tinted by the `.icon-*` class the stylesheet gives it. */
export const AppIcon: React.FC<{ name: string; size?: number }> = ({ name, size = 28 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
    {glyphs[name] ?? glyphs.about}
  </svg>
)
