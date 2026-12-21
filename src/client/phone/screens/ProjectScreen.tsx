import React from 'react'
import { IoChevronForward } from 'react-icons/io5'
import ProjectArt from '../../components/ProjectArt'
import VisitLink from '../../components/VisitLink'
import type { Project } from '../../content/projects'
import ProjectIcon from './ProjectIcon'
import Screen from './Screen'

/** One project's page, laid out as an app store lays out an app. */
const ProjectScreen: React.FC<{ project: Project }> = ({ project }) => (
  <Screen>
    <div className="ios-product">
      <ProjectIcon category={project.category} />
      <div>
        <p className="ios-product-name">{project.name}</p>
        <VisitLink
          project={project}
          verb={project.category === 'games' ? 'Play' : 'Visit'}
          className="ios-pill"
        />
      </div>
    </div>
    {project.art && (
      <div className="ios-group jw-work-art">
        <ProjectArt id={project.art} />
      </div>
    )}
    <div className="ios-group ios-prose">
      <p>{project.blurb}</p>
    </div>
    <p className="ios-heading">Built with</p>
    <ul className="ios-chips">
      {project.tags.map((tag) => (
        <li key={tag}>{tag}</li>
      ))}
    </ul>
    <div className="ios-group">
      <a className="ios-row" href={project.source} target="_blank" rel="noopener noreferrer">
        <span className="ios-row-main">Source on GitHub</span>
        <IoChevronForward className="ios-chevron" aria-hidden="true" />
      </a>
    </div>
  </Screen>
)

export default ProjectScreen
