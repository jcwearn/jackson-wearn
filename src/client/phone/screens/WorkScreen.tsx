import React, { useRef } from 'react'
import ProjectArt from '../../components/ProjectArt'
import { projects } from '../../content/projects'
import { useScrollFx } from '../../desktop/useScrollFx'
import Screen from './Screen'

const featured = projects.filter((p) => p.featured)

/** The featured projects as an app store's cards; tapping one opens its page. */
const WorkScreen: React.FC<{ show: (source: string) => void }> = ({ show }) => {
  const scroller = useRef<HTMLDivElement>(null)
  useScrollFx(scroller)

  return (
    <Screen ref={scroller} title="Selected work">
      <ul className="ios-stack">
        {featured.map((project) => (
          <li key={project.source}>
            <button
              type="button"
              data-fx-card
              className="ios-feature jw-work-card"
              onClick={() => show(project.source)}
            >
              {project.art && (
                <span className="jw-work-art">
                  <ProjectArt id={project.art} />
                </span>
              )}
              <span className="ios-feature-text">
                <span className="ios-feature-name">{project.name}</span>
                <span className="ios-secondary ios-clamp">{project.blurb}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Screen>
  )
}

export default WorkScreen
