import React, { useRef } from 'react'
import VisitLink from '../components/VisitLink'
import { projects } from '../content/projects'
import { useScrollFx } from '../desktop/useScrollFx'

const featured = projects.filter((p) => p.featured)

/** The featured projects as large cards. The Projects window has the full list. */
const WorkWindow: React.FC = () => {
  const scroller = useRef<HTMLDivElement>(null)
  useScrollFx(scroller)

  return (
    <div ref={scroller} className="jw-work">
      <p className="jw-muted px-1 pb-4 text-sm">
        A few things I have built outside work. The Projects window has all of them.
      </p>
      <ul className="flex flex-col gap-6">
        {featured.map((project) => (
          <li key={project.source}>
            <article data-fx-card className="jw-card jw-work-card flex flex-col">
              {project.picture && (
                <div className="jw-work-picture">
                  <img
                    data-fx-picture
                    src={project.picture.src}
                    alt={project.picture.alt}
                    width="1200"
                    height="750"
                  />
                </div>
              )}
              <div className="p-4">
                <h3 className="text-xl font-bold">{project.name}</h3>
                <p className="jw-muted mt-2 text-sm">{project.blurb}</p>
                <ul className="mt-3 flex flex-wrap gap-1.5">
                  {project.tags.map((tag) => (
                    <li key={tag} className="jw-tag">
                      {tag}
                    </li>
                  ))}
                </ul>
                <p className="mt-4 flex gap-3">
                  <VisitLink project={project} className="jw-button" />
                  <a
                    href={project.source}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="jw-button jw-button-quiet"
                  >
                    Source
                  </a>
                </p>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default WorkWindow
