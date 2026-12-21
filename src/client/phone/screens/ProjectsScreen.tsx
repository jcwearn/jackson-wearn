import React from 'react'
import { IoChevronForward } from 'react-icons/io5'
import { type Category, categories, projects } from '../../content/projects'
import ProjectIcon from './ProjectIcon'
import Screen from './Screen'

/**
 * One category at a time, picked by a segmented control. The pick is held by
 * the shell, so coming back from a project's page finds the same list.
 */
const ProjectsScreen: React.FC<{
  category: Category
  pick: (category: Category) => void
  show: (source: string) => void
}> = ({ category, pick, show }) => (
  <Screen>
    <div className="jwm-segments" role="group" aria-label="Project sections">
      {categories.map((c) => (
        <button
          key={c.id}
          type="button"
          aria-pressed={c.id === category}
          onClick={() => pick(c.id)}
        >
          {c.short}
        </button>
      ))}
    </div>
    <p className="jwm-caption">{categories.find((c) => c.id === category)?.blurb}</p>
    <ul className="jwm-group">
      {projects
        .filter((p) => p.category === category)
        .map((project) => (
          <li key={project.source}>
            <button type="button" className="jwm-row" onClick={() => show(project.source)}>
              <ProjectIcon category={project.category} />
              <span className="jwm-row-main">
                <span>{project.name}</span>
                <span className="jwm-secondary jwm-one-line">{project.tags.join(' · ')}</span>
              </span>
              <IoChevronForward className="jwm-chevron" aria-hidden="true" />
            </button>
          </li>
        ))}
    </ul>
  </Screen>
)

export default ProjectsScreen
