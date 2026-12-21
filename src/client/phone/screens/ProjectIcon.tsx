import React from 'react'
import type { IconType } from 'react-icons'
import { IoConstruct, IoGameController, IoGlobeOutline, IoServer } from 'react-icons/io5'
import type { Category } from '../../content/projects'

const icons: Record<Category, IconType> = {
  sites: IoGlobeOutline,
  games: IoGameController,
  infrastructure: IoServer,
  tooling: IoConstruct,
}

/** A project's app icon: coloured and drawn by its category. */
const ProjectIcon: React.FC<{ category: Category }> = ({ category }) => (
  <span className={`ios-icon ios-icon-${category}`} aria-hidden="true">
    {React.createElement(icons[category])}
  </span>
)

export default ProjectIcon
