import React from 'react'
import { IoChevronForward } from 'react-icons/io5'
import ProjectArt from '../../components/ProjectArt'
import VisitLink from '../../components/VisitLink'
import type { Project } from '../../content/projects'
import ProjectIcon from './ProjectIcon'
import Screen from './Screen'

/** One project's page: its icon and link first, then the drawing and details. */
const ProjectScreen: React.FC<{ project: Project }> = ({ project }) => (
  <Screen>
    <div className="jwm-product">
      <ProjectIcon category={project.category} />
      <div>
        <p className="jwm-product-name">{project.name}</p>
        <VisitLink
          project={project}
          verb={project.category === 'games' ? 'Play' : 'Visit'}
          className="jwm-pill"
        />
      </div>
    </div>
    {project.art && (
      <div className="jwm-group jw-work-art">
        <ProjectArt id={project.art} />
      </div>
    )}
    <div className="jwm-group jwm-prose">
      <p>{project.blurb}</p>
    </div>
    <p className="jwm-heading">Built with</p>
    <ul className="jwm-chips">
      {project.tags.map((tag) => (
        <li key={tag}>{tag}</li>
      ))}
    </ul>
    <div className="jwm-group">
      <a className="jwm-row" href={project.source} target="_blank" rel="noopener noreferrer">
        <span className="jwm-row-main">Source on GitHub</span>
        <IoChevronForward className="jwm-chevron" aria-hidden="true" />
      </a>
    </div>
  </Screen>
)

export default ProjectScreen
