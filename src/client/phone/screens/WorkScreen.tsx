import React, { useRef } from 'react'
import ProjectArt from '../../components/ProjectArt'
import { projects } from '../../content/projects'
import { useScrollFx } from '../../desktop/useScrollFx'
import Screen from './Screen'

const featured = projects.filter((p) => p.featured)

/** The featured projects as large cards; tapping one opens its page. */
const WorkScreen: React.FC<{ show: (source: string) => void }> = ({ show }) => {
  const scroller = useRef<HTMLDivElement>(null)
  useScrollFx(scroller)

  return (
    <Screen ref={scroller}>
      <ul className="jwm-stack">
        {featured.map((project) => (
          <li key={project.source}>
            <button
              type="button"
              data-fx-card
              className="jwm-feature jw-work-card"
              onClick={() => show(project.source)}
            >
              {project.art && (
                <span className="jw-work-art">
                  <ProjectArt id={project.art} />
                </span>
              )}
              <span className="jwm-feature-text">
                <span className="jwm-feature-name">{project.name}</span>
                <span className="jwm-secondary jwm-clamp">{project.blurb}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Screen>
  )
}

export default WorkScreen
