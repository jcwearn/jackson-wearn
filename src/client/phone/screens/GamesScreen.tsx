import React from 'react'
import ProjectArt from '../../components/ProjectArt'
import VisitLink from '../../components/VisitLink'
import { projects } from '../../content/projects'
import Screen from './Screen'

const games = projects.filter((p) => p.category === 'games')

const GamesScreen: React.FC<{ show: (source: string) => void }> = ({ show }) => (
  <Screen>
    <ul className="jwm-stack">
      {games.map((game) => (
        <li key={game.source} className="jwm-feature">
          {game.art && (
            <div className="jw-work-art">
              <ProjectArt id={game.art} />
            </div>
          )}
          <div className="jwm-game">
            <button type="button" className="jwm-game-name" onClick={() => show(game.source)}>
              <span className="jwm-feature-name">{game.name}</span>
              <span className="jwm-link">Details</span>
            </button>
            <VisitLink project={game} verb="Play" className="jwm-pill" />
          </div>
        </li>
      ))}
    </ul>
  </Screen>
)

export default GamesScreen
