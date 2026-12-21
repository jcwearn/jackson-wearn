import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import App from '../App'
import { gameFacts } from '../content/games'
import { projects } from '../content/projects'

const games = projects.filter((p) => p.category === 'games')

const dock = () => within(screen.getByRole('contentinfo'))
// Queries by role skip a minimized or closed window, so this finds only a window on screen.
const win = (name: string) => screen.getByRole('region', { name })
const launcher = () => within(win('Games'))
const openGames = () => {
  render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  )
  fireEvent.click(dock().getByRole('button', { name: 'Games' }))
}
const play = (name: string) =>
  fireEvent.click(launcher().getByRole('link', { name: `Play ${name}` }))
const button = (name: string) => screen.getByRole('button', { name })
const screenOf = (name: string) => screen.queryByRole('dialog', { name })

// Intent, for the whole file: the approved plan "Games as a game launcher". The library
// sits beside one game's page, Play covers the page rather than using the Browser, Back
// to Games keeps the game running, and Stop or closing Games ends it.
describe('games launcher', () => {
  it('opens on the first game, with a library of every game', () => {
    openGames()

    const tabs = launcher().getAllByRole('tab')
    expect(tabs.map((tab) => tab.textContent)).toEqual(games.map((g) => g.name))
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true')
    expect(launcher().getByRole('tabpanel', { name: 'Borderline' })).toBeInTheDocument()
    expect(launcher().getByRole('link', { name: 'Play Borderline' })).toHaveAttribute(
      'href',
      'https://borderline.golf',
    )
  })

  it('picks a game with the arrows, Home and End, wrapping at the ends', () => {
    openGames()
    const press = (key: string) =>
      fireEvent.keyDown(launcher().getByRole('tab', { selected: true }), { key })
    const picked = (name: string) => {
      const tab = launcher().getByRole('tab', { name })
      expect(tab).toHaveAttribute('aria-selected', 'true')
      expect(tab).toHaveFocus()
      expect(launcher().getByRole('tabpanel', { name })).toBeInTheDocument()
    }

    press('ArrowDown')
    picked('Hivemind')
    press('End')
    picked('Slug Zone')
    press('ArrowRight')
    picked('Borderline')
    press('ArrowUp')
    picked('Slug Zone')
    press('Home')
    picked('Borderline')
    // Held with these they are the browser's own shortcuts, Back among them.
    for (const held of ['altKey', 'ctrlKey', 'metaKey']) {
      const tab = launcher().getByRole('tab', { selected: true })
      expect(fireEvent.keyDown(tab, { key: 'ArrowLeft', [held]: true })).toBe(true)
      picked('Borderline')
    }
  })

  it('plays a game over the page, not in the Browser', () => {
    openGames()

    play('Borderline')

    const game = screen.getByRole('dialog', { name: 'Borderline' })
    expect(within(game).getByTitle('Borderline')).toHaveAttribute('src', 'https://borderline.golf')
    expect(within(game).getByTitle('Borderline')).toHaveFocus()
    expect(screen.queryByRole('region', { name: 'Browser' })).toBeNull()
  })

  it('leaves a modified click on Play to the browser', () => {
    openGames()

    const link = launcher().getByRole('link', { name: 'Play Borderline' })

    expect(fireEvent.click(link, { metaKey: true })).toBe(true)
    expect(screenOf('Borderline')).toBeNull()
  })

  it('keeps the game running after Back to Games, and returns to it', () => {
    openGames()
    play('Borderline')
    const frame = screen.getByTitle('Borderline')

    fireEvent.click(button('Back to Games'))

    expect(screenOf('Borderline')).toBeNull()
    expect(launcher().getByRole('tab', { name: /^Borderline.*Playing$/ })).toBeInTheDocument()
    expect(button('Show game')).toHaveFocus()

    fireEvent.click(button('Show game'))

    // The same frame: a new one would have loaded the game again.
    expect(within(screen.getByRole('dialog')).getByTitle('Borderline')).toBe(frame)
  })

  // The approved plan: a hidden game is quiet, and is not ended to make it so.
  it('asks for a hidden game to be quiet, and tells its frame whether it is hidden', () => {
    openGames()
    play('Borderline')
    const frame = screen.getByTitle<HTMLIFrameElement>('Borderline')
    const told = vi.spyOn(frame.contentWindow!, 'postMessage').mockImplementation(() => {})
    const message = (hidden: boolean) => [
      { type: 'jw:visibility', hidden },
      'https://borderline.golf',
    ]

    expect(frame).toHaveAttribute('allow', "media-playback-while-not-visible 'none'")

    fireEvent.click(button('Back to Games'))
    // A page the game moves to while hidden has to hear it too.
    fireEvent.load(frame)
    fireEvent.click(button('Show game'))
    fireEvent.load(frame)

    expect(told.mock.calls).toEqual([true, true, false, false].map(message))
  })

  it.each(['Stop Borderline', 'Stop'])('ends the game from "%s" and puts focus on Play', (stop) => {
    openGames()
    play('Borderline')
    if (stop === 'Stop') fireEvent.click(button('Back to Games'))

    fireEvent.click(button(stop))

    expect(screen.queryByTitle('Borderline')).toBeNull()
    expect(launcher().queryByRole('tab', { name: /Playing/ })).toBeNull()
    expect(launcher().getByRole('link', { name: 'Play Borderline' })).toHaveFocus()
  })

  it('runs one game at a time', () => {
    openGames()
    play('Borderline')
    fireEvent.click(button('Back to Games'))

    fireEvent.click(launcher().getByRole('tab', { name: 'Hivemind' }))
    play('Hivemind')

    expect(screen.queryByTitle('Borderline')).toBeNull()
    expect(screen.getByTitle('Hivemind')).toBeInTheDocument()
  })

  it('keeps the game when Games is minimized and ends it when Games is closed', () => {
    openGames()
    play('Borderline')
    fireEvent.click(button('Back to Games'))

    fireEvent.click(button('Minimize Games'))
    expect(screen.getByTitle('Borderline')).toBeInTheDocument()

    fireEvent.click(dock().getByRole('button', { name: 'Games' }))
    fireEvent.click(button('Close Games'))
    expect(screen.queryByTitle('Borderline')).toBeNull()
  })

  // The launcher looks facts up by source, so a mistyped key would drop them without a sound.
  it('keys every game’s facts to a game', () => {
    const sources = games.map((g) => g.source)
    for (const key of Object.keys(gameFacts)) expect(sources).toContain(key)
  })
})
