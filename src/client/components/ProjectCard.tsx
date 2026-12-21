import React from 'react'
import type { Project } from '../content/projects'
import VisitLink from './VisitLink'

// Sized for a two-column grid, so it runs tighter than a full-width card would:
// h-full keeps cards in a row the same height whatever the blurb length, and the
// footer is pushed down with mt-auto so the links line up across a row.
const ProjectCard: React.FC<{ project: Project }> = ({ project }) => {
  const { name, source, blurb, tags } = project

  return (
    <article className="jw-card flex h-full flex-col p-4 text-left">
      <h3 className="text-lg font-bold">{name}</h3>

      <p className="jw-muted mt-2 text-sm">{blurb}</p>

      <ul className="mt-3 flex flex-wrap gap-1.5">
        {tags.map((tag) => (
          <li key={tag} className="jw-tag">
            {tag}
          </li>
        ))}
      </ul>

      {/* Several projects are infrastructure with no site, so Visit is
          there only when there is somewhere to go. */}
      <p className="mt-auto flex gap-3 pt-4">
        <VisitLink project={project} className="jw-button jw-button-small" />
        <a
          href={source}
          target="_blank"
          rel="noopener noreferrer"
          className="jw-button jw-button-small jw-button-quiet"
        >
          Source
        </a>
      </p>
    </article>
  )
}

export default ProjectCard
