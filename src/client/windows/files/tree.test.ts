import { describe, expect, it } from 'vitest'
import { projects } from '../../content/projects'
import { lookup } from '../../desktop/terminalFs'
import { commonTags, kindOf, pathOf, rowsOf, search } from './tree'

const names = (list: { name: string }[]) => list.map((p) => p.name)
const named = (name: string) => projects.find((p) => p.name === name)!

// The ask: four folders of files, and no invented facts.
describe('the Projects tree', () => {
  it('lists each project once, under the folder it belongs to', () => {
    let folder = ''
    const filed = rowsOf('root', '', new Set()).flatMap((row) => {
      if (row.kind === 'folder') {
        folder = row.id
        return []
      }
      return [[row.id, folder]]
    })

    expect(filed).toHaveLength(projects.length)
    expect(new Map(filed as [string, string][])).toEqual(
      new Map(projects.map((p) => [p.source, p.category])),
    )
  })

  it('leaves out the files of a closed folder, and keeps the folder', () => {
    const rows = rowsOf('root', '', new Set(['games']))

    expect(rows).toContainEqual({ kind: 'folder', id: 'games' })
    expect(rows.map((r) => r.id)).not.toContain(named('Hivemind').source)
  })

  // The ask: a place for each technology three or more projects use.
  it('offers a technology as a place only from three projects up', () => {
    for (const tag of new Set(projects.flatMap((p) => p.tags))) {
      const users = projects.filter((p) => p.tags.includes(tag)).length
      expect(commonTags.includes(tag), tag).toBe(users >= 3)
    }
  })

  // The ask: the bottom bar shows the Terminal's path.
  it('names each project by a path the terminal can read', () => {
    for (const project of projects) {
      const path = pathOf('root', project).replace('~', 'home/jackson').split('/')
      expect(lookup(path)).toMatchObject({ text: expect.arrayContaining([`# ${project.name}`]) })
    }
  })

  it('calls a game a Game, a live site a Website and the rest a Repository', () => {
    expect(kindOf(named('Hivemind'))).toBe('Game')
    expect(kindOf(named('World Clock'))).toBe('Website')
    expect(kindOf(named('agent-hub'))).toBe('Repository')
  })
})

// The ask: search over names, technologies and folder names.
describe('Projects search', () => {
  it('matches the start of a word in a name, a technology or a folder', () => {
    expect(names(search('slug'))).toContain('Slug Zone')
    expect(names(search('github act'))).toEqual(
      names(projects.filter((p) => p.tags.includes('GitHub Actions'))),
    )
    expect(names(search('tooling'))).toEqual(
      names(projects.filter((p) => p.category === 'tooling')),
    )
    // Inside "agent-hub" and "Kubernetes", at the start of no word there.
    expect(names(search('ub'))).not.toContain('agent-hub')
    expect(names(search('ub'))).not.toContain('k3s-cluster')
  })
})
