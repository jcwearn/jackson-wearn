import React from 'react'
import { useDesktop } from '../desktop/desktopContext'

// The Worker's assets serve index.html for unmatched paths (single-page-
// application mode), so this renders with a 200 rather than a 404 status. That
// is the trade for having a client-side router; see CLAUDE.md.
const NotFound: React.FC = () => {
  const d = useDesktop()

  return (
    <div className="p-5 text-left">
      <p>That page doesn&apos;t exist.</p>
      <p className="mt-4">
        <button type="button" className="jw-button" onClick={() => d.open('about')}>
          Back to the desktop
        </button>
      </p>
    </div>
  )
}

export default NotFound
