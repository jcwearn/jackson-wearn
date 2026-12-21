import React from 'react'
import ProjectArt from '../../components/ProjectArt'
import VisitLink from '../../components/VisitLink'
import { type Category, type Project, projects } from '../../content/projects'
import { FolderIcon } from './FileIcon'
import { filesIn, folderOf, folders, plural } from './tree'

/** What is selected: a project's links and description, links first so they show without scrolling. */
export const ProjectPreview: React.FC<{ project: Project }> = ({ project }) => (
  <article className="jw-files-about">
    {project.art && (
      <div className="jw-files-art jw-work-art">
        <ProjectArt id={project.art} />
      </div>
    )}
    <header>
      <h3 className="jw-serif">{project.name}</h3>
      <p className="jw-muted">{folderOf(project.category).label}</p>
      <p className="jw-files-links">
        <VisitLink project={project} className="jw-button jw-button-small" />
        <a
          href={project.source}
          target="_blank"
          rel="noopener noreferrer"
          className="jw-button jw-button-small jw-button-quiet"
        >
          Source
        </a>
      </p>
    </header>
    <p>{project.blurb}</p>
    <ul className="jw-files-tags" aria-label="Built with">
      {project.tags.map((tag) => (
        <li key={tag} className="jw-tag">
          {tag}
        </li>
      ))}
    </ul>
  </article>
)

/** A folder's own words, or the whole window's when nothing is selected. */
export const FolderPreview: React.FC<{ id?: Category }> = ({ id }) => (
  <article className="jw-files-about jw-files-about-folder">
    <FolderIcon />
    <header>
      <h3 className="jw-serif">{id ? folderOf(id).label : 'Projects'}</h3>
      <p className="jw-muted">
        {id
          ? plural(filesIn(id).length)
          : `${plural(projects.length)} in ${folders.length} folders`}
      </p>
    </header>
    <p>{id ? folderOf(id).blurb : 'Things I’ve built outside work.'}</p>
  </article>
)
