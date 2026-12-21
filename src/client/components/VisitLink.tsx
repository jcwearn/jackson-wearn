import React from 'react'
import { useOptionalDesktop } from '../desktop/desktopContext'
import type { Project } from '../content/projects'

/**
 * Visit is a real link. Inside the desktop a plain click opens the site in the
 * Browser window instead. A site that cannot be framed (noEmbed) still opens
 * there, and the Browser window explains and offers a new tab. Modified clicks are left to
 * the browser so open-in-new-tab still works.
 */
const VisitLink: React.FC<{ project: Project; className?: string; verb?: string }> = ({
  project,
  className,
  verb = 'Visit',
}) => {
  const desktop = useOptionalDesktop()
  if (!project.url) return null
  const { url, name } = project

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${verb} ${name}`}
      className={className}
      onClick={(e) => {
        if (!desktop || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
        e.preventDefault()
        desktop.openSite(url)
      }}
    >
      {verb}
    </a>
  )
}

export default VisitLink
