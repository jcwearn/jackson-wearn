import React, { useEffect, useId, useRef, useState } from 'react'
import { IoOpenOutline, IoPlay, IoStop } from 'react-icons/io5'
import ProjectArt from '../components/ProjectArt'
import { gameFacts } from '../content/games'
import { projects, type Project } from '../content/projects'
import GameScreen from './GameScreen'
import './games.css'

const games = projects.filter((p) => p.category === 'games' && p.url)

/** One game: its drawing, Play, and what the site knows about it. */
const GamePage: React.FC<{
  game: Project
  playing: boolean
  onPlay: () => void
  onStop: () => void
}> = ({ game, playing, onPlay, onStop }) => {
  const about = gameFacts[game.source]

  return (
    <>
      <header className="jw-game-hero">
        {game.art && (
          <>
            <div className="jw-game-far">
              <ProjectArt id={game.art} />
            </div>
            <div className="jw-game-near">
              <ProjectArt id={game.art} />
            </div>
          </>
        )}
        <div className="jw-game-name">
          <h3 className="jw-serif">{game.name}</h3>
          {about && <p>{about.kind}</p>}
        </div>
      </header>
      <div className="jw-game-bar">
        {playing ? (
          <>
            <button type="button" className="jw-button jw-play jw-button-quiet" onClick={onStop}>
              <IoStop aria-hidden="true" /> Stop
            </button>
            <button type="button" className="jw-button jw-button-quiet" data-show onClick={onPlay}>
              Show game
            </button>
          </>
        ) : (
          <>
            <a
              href={game.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Play ${game.name}`}
              className="jw-button jw-play"
              onClick={(e) => {
                if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
                e.preventDefault()
                onPlay()
              }}
            >
              <IoPlay aria-hidden="true" /> Play
            </a>
            <a
              href={game.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${game.name} in a new tab`}
              className="jw-button jw-button-quiet"
            >
              New tab <IoOpenOutline aria-hidden="true" className="ml-1.5" />
            </a>
          </>
        )}
        <a
          href={game.source}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Source of ${game.name}`}
          className="jw-button jw-button-quiet"
        >
          Source
        </a>
        <p className="jw-game-state" role="status" data-playing={playing || undefined}>
          {playing ? 'Playing now' : 'Opens full screen'}
        </p>
      </div>
      <div className="jw-game-more">
        {about && (
          <dl className="jw-game-facts">
            {about.facts.map(({ label, value }) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        )}
        <section className="jw-game-about">
          <h4>About this game</h4>
          <p>{game.blurb}</p>
        </section>
        <section className="jw-game-built">
          <h4>Built with</h4>
          <ul>
            {game.tags.map((tag) => (
              <li key={tag} className="jw-tag">
                {tag}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}

/** A launcher: the library down the side, the picked game's page beside it. */
const GamesWindow: React.FC = () => {
  const [picked, setPicked] = useState(games[0].source)
  const [running, setRunning] = useState<Project | null>(null)
  const [shown, setShown] = useState(false)
  const list = useRef<HTMLDivElement>(null)
  const page = useRef<HTMLDivElement>(null)
  const game = games.find((g) => g.source === picked)!
  // Not the game's name: a space would split aria-labelledby into two ids.
  const id = useId()
  const tabId = (g: Project) => `${id}tab${games.indexOf(g)}`
  const pageId = `${id}page`

  const play = (g: Project) => {
    setRunning(g)
    setShown(true)
  }
  const stop = () => {
    setShown(false)
    setRunning(null)
  }

  // Leaving a game puts focus where the visitor would go next: back into the
  // game if it is still running, and on Play if it was stopped.
  const wasShown = useRef(false)
  const wasRunning = useRef<Project | null>(null)
  useEffect(() => {
    if ((wasShown.current && !shown) || (wasRunning.current && !running)) {
      page.current?.querySelector<HTMLElement>(running ? '[data-show]' : '.jw-play')?.focus()
    }
    wasShown.current = shown
    wasRunning.current = running
  }, [shown, running])

  const onKeyDown = (e: React.KeyboardEvent) => {
    // With these held an arrow or Home is the browser's, such as Back.
    if (e.altKey || e.ctrlKey || e.metaKey) return
    const at = games.indexOf(game)
    const to = {
      ArrowDown: at + 1,
      ArrowRight: at + 1,
      ArrowUp: at - 1,
      ArrowLeft: at - 1,
      Home: 0,
      End: games.length - 1,
    }[e.key]
    if (to === undefined) return
    e.preventDefault()
    const next = (to + games.length) % games.length
    setPicked(games[next].source)
    list.current?.querySelectorAll<HTMLElement>('[role=tab]')[next].focus()
  }

  return (
    <div className="jw-launcher">
      <div className="jw-launcher-in">
        <div className="jw-library">
          <p className="jw-library-title" aria-hidden="true">
            <span>Library</span>
            <span>{games.length}</span>
          </p>
          <div
            ref={list}
            className="jw-library-list"
            role="tablist"
            aria-label="Library"
            onKeyDown={onKeyDown}
          >
            {games.map((g) => {
              const playing = running === g
              return (
                <button
                  key={g.source}
                  type="button"
                  role="tab"
                  id={tabId(g)}
                  aria-selected={g === game}
                  aria-controls={pageId}
                  tabIndex={g === game ? 0 : -1}
                  data-playing={playing || undefined}
                  className="jw-library-item"
                  onClick={() => setPicked(g.source)}
                >
                  <span className="jw-library-icon" aria-hidden="true">
                    {g.art && <ProjectArt id={g.art} />}
                  </span>
                  <span className="jw-library-text">
                    <span>{g.name}</span>
                    {playing && <span className="jw-library-state">Playing</span>}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
        <div
          key={game.source}
          ref={page}
          id={pageId}
          className="jw-game"
          role="tabpanel"
          tabIndex={0}
          aria-labelledby={tabId(game)}
        >
          <GamePage
            game={game}
            playing={running === game}
            onPlay={() => play(game)}
            onStop={stop}
          />
        </div>
      </div>
      {running && (
        <GameScreen
          key={running.source}
          game={running}
          shown={shown}
          onBack={() => setShown(false)}
          onStop={stop}
        />
      )}
    </div>
  )
}

export default GamesWindow
