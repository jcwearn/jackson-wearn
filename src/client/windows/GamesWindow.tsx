import React from 'react'
import ProjectArt from '../components/ProjectArt'
import VisitLink from '../components/VisitLink'
import { projects } from '../content/projects'

const games = projects.filter((p) => p.category === 'games')

/** A launcher for every game on the site. Play opens it in the Browser window. */
const GamesWindow: React.FC = () => (
  <div className="jw-games">
    <p className="jw-muted px-1 pb-4 text-sm">Pick one. Each opens in the Browser window.</p>
    <ul className="jw-games-grid">
      {games.map((game) => (
        <li key={game.source}>
          <article className="jw-card flex h-full flex-col">
            {game.art && (
              <div className="jw-work-art">
                <ProjectArt id={game.art} />
              </div>
            )}
            <div className="flex flex-1 flex-col p-4">
              <h3 className="text-lg font-bold">{game.name}</h3>
              <p className="jw-muted mt-2 flex-1 text-sm">{game.blurb}</p>
              <p className="mt-4 flex gap-3">
                <VisitLink project={game} verb="Play" className="jw-button" />
                <a
                  href={game.source}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="jw-button jw-button-quiet"
                >
                  Source
                </a>
              </p>
            </div>
          </article>
        </li>
      ))}
    </ul>
  </div>
)

export default GamesWindow
