import React from 'react'
import { useOptionalDesktop } from '../desktop/desktopContext'
import type { Project } from '../content/projects'

/**
 * Visit is a real link. Inside the desktop a plain click opens the site in the
 * Browser window instead, unless the site cannot be framed (noEmbed), in which
 * case it opens in a new tab like everywhere else. Modified clicks are left to
 * the browser so open-in-new-tab still works.
 */
const VisitLink: React.FC<{ project: Project; className?: string }> = ({ project, className }) => {
  const desktop = useOptionalDesktop()
  if (!project.url) return null
  const { url, name, noEmbed } = project

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Visit ${name}`}
      className={className}
      onClick={(e) => {
        if (
          !desktop ||
          noEmbed ||
          e.button !== 0 ||
          e.metaKey ||
          e.ctrlKey ||
          e.shiftKey ||
          e.altKey
        )
          return
        e.preventDefault()
        desktop.openSite(url)
      }}
    >
      Visit
    </a>
  )
}

export default VisitLink
