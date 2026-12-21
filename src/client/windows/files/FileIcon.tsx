import React from 'react'
import type { IconType } from 'react-icons'
import {
  IoConstruct,
  IoFolder,
  IoFolderOpen,
  IoGameController,
  IoGlobeOutline,
  IoServer,
} from 'react-icons/io5'
import ProjectArt from '../../components/ProjectArt'
import type { Category, Project } from '../../content/projects'

const glyphs: Record<Category, IconType> = {
  sites: IoGlobeOutline,
  games: IoGameController,
  infrastructure: IoServer,
  tooling: IoConstruct,
}

export const FolderIcon: React.FC<{ open?: boolean }> = ({ open }) =>
  React.createElement(open ? IoFolderOpen : IoFolder, {
    className: 'jw-files-folder',
    'aria-hidden': true,
  })

/** A sheet of paper with its folder's mark. Large, a project with a drawing shows that instead. */
export const FileIcon: React.FC<{ project: Project; large?: boolean }> = ({ project, large }) => {
  if (large && project.art) {
    return (
      <span className="jw-files-thumb jw-work-art" aria-hidden="true">
        <ProjectArt id={project.art} />
      </span>
    )
  }
  return (
    <span className="jw-files-sheet" data-folder={project.category} aria-hidden="true">
      <svg viewBox="0 0 40 48">
        <path d="M3 5a3 3 0 0 1 3-3h20l11 11v30a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z" />
        <path d="M26 2v8a3 3 0 0 0 3 3h8" />
      </svg>
      {React.createElement(glyphs[project.category])}
    </span>
  )
}
