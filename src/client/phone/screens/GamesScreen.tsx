import React from 'react'
import ProjectArt from '../../components/ProjectArt'
import VisitLink from '../../components/VisitLink'
import { projects } from '../../content/projects'
import Screen from './Screen'

const games = projects.filter((p) => p.category === 'games')

const GamesScreen: React.FC<{ show: (source: string) => void }> = ({ show }) => (
  <Screen title="Games">
    <ul className="ios-stack">
      {games.map((game) => (
        <li key={game.source} className="ios-feature">
          {game.art && (
            <div className="jw-work-art">
              <ProjectArt id={game.art} />
            </div>
          )}
          <div className="ios-game">
            <button type="button" className="ios-game-name" onClick={() => show(game.source)}>
              <span className="ios-feature-name">{game.name}</span>
              <span className="ios-link">Details</span>
            </button>
            <VisitLink project={game} verb="Play" className="ios-pill" />
          </div>
        </li>
      ))}
    </ul>
  </Screen>
)

export default GamesScreen
