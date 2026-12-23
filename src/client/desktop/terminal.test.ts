import { describe, expect, it } from 'vitest'
import { projects } from '../content/projects'
import { COMMANDS, type Context, type Result, complete, execute, plain } from './terminal'
import { HOME } from './terminalFs'

const at = (...path: string[]): Context => ({ dark: true, cwd: [...HOME, ...path], prev: HOME })
const home = at()
const text = (r: Result) => r.lines.map(plain)

// What the first terminal lacked: no cd, an ls that does not
// say files from folders, ls flags that did nothing, and folders that held only
// programs. These tests are those complaints, one by one.
describe('ls', () => {
  it('lists the home folder, without dotfiles, in one row', () => {
    expect(text(execute('ls', home))).toEqual([
      'about.txt  contact.eml  games  projects  resume.pdf  trash',
    ])
  })

  it('colours folders and programs apart from files', () => {
    const [row] = execute('ls', home).lines
    expect(row.find((s) => s.text === 'games')?.kind).toBe('dir')
    expect(row.find((s) => s.text === 'about.txt')?.kind).toBeUndefined()
    const [games] = execute('ls', at('games')).lines
    expect(games.find((s) => s.text === 'borderline')?.kind).toBe('exec')
  })

  it('shows dotfiles, . and .. with -a', () => {
    expect(text(execute('ls -a', home))[0].split('  ')).toEqual([
      '.',
      '..',
      'about.txt',
      'contact.eml',
      'games',
      '.plan',
      'projects',
      'resume.pdf',
      'trash',
    ])
  })

  it('puts each name on its own line with -1', () => {
    expect(text(execute('ls -1', home))).toEqual([
      'about.txt',
      'contact.eml',
      'games',
      'projects',
      'resume.pdf',
      'trash',
    ])
  })

  it('marks folders with a slash and programs with a star under -F', () => {
    expect(text(execute('ls -F', at('games')))[0]).toBe('borderline*  hivemind*  slug.zone*')
    expect(text(execute('ls -F', home))[0]).toContain('games/')
  })

  it('shows permissions, size and date with -l, folders first marked d', () => {
    const rows = text(execute('ls -l', home))
    expect(rows[0]).toMatch(/^total \d+$/)
    const byName = (name: string) => rows.find((r) => r.endsWith(` ${name}`))!
    expect(byName('games')).toMatch(/^drwxr-xr-x\s+\d+ jackson\s+staff\s+4096 Mar\s+2 18:05 games$/)
    expect(byName('about.txt')).toMatch(
      /^-rw-r--r--\s+1 jackson\s+staff\s+\d+ Mar 14 10:20 about\.txt$/,
    )
    expect(text(execute('ls -l', at('games')))[1]).toMatch(/^-rwxr-xr-x/)
  })

  it('reads sizes as 4.0K with -lh', () => {
    expect(text(execute('ls -lh', home)).find((r) => r.endsWith(' games'))).toMatch(/\s4\.0K\s/)
  })

  // -lart: long, all, reversed, by time. Oldest first, with . and .. on top.
  it('combines flags: -lart lists everything, oldest first', () => {
    const names = text(execute('ls -lart', home))
      .slice(1)
      .map((r) => r.split(' ').pop())
    expect(names).toEqual([
      '.',
      '..',
      'trash',
      '.plan',
      'contact.eml',
      'resume.pdf',
      'projects',
      'games',
      'about.txt',
    ])
  })

  it('lists newest first with -t', () => {
    expect(text(execute('ls -t', home))[0]).toBe(
      'about.txt  games  projects  resume.pdf  contact.eml  trash',
    )
  })

  it('lists another folder: ls projects', () => {
    expect(text(execute('ls projects', home))).toEqual(['games  infrastructure  sites  tooling'])
  })

  it('lists a folder under a folder, one markdown file per project', () => {
    const row = text(execute('ls projects/infrastructure', home))[0]
    for (const name of ['k3s-cluster.md', 'homeassistant-config.md', 'agent-hub.md']) {
      expect(row).toContain(name)
    }
  })

  it('names each folder when given several, and says when one is missing', () => {
    expect(text(execute('ls games trash nope', home))).toEqual([
      'ls: nope: No such file or directory',
      'games:',
      'borderline  hivemind  slug.zone',
      '',
      'trash:',
    ])
  })

  it('lists a file by its name', () => {
    expect(text(execute('ls about.txt', home))).toEqual(['about.txt'])
  })

  it('refuses a flag it does not know', () => {
    expect(text(execute('ls -z', home))[0]).toBe("ls: invalid option -- 'z'")
  })
})

describe('cd, pwd and the prompt', () => {
  it('moves into a folder and back out', () => {
    const inProjects = execute('cd projects', home)
    expect(inProjects.cwd).toEqual([...HOME, 'projects'])
    expect(execute('cd ..', { ...home, cwd: inProjects.cwd! }).cwd).toEqual(HOME)
  })

  it('takes a path through several folders, and ~', () => {
    expect(execute('cd projects/infrastructure', home).cwd).toEqual([
      ...HOME,
      'projects',
      'infrastructure',
    ])
    expect(execute('cd ~', at('games')).cwd).toEqual(HOME)
    expect(execute('cd', at('games')).cwd).toEqual(HOME)
    expect(execute('cd ~/games', at('projects')).cwd).toEqual([...HOME, 'games'])
  })

  it('goes back with cd - and prints where it went', () => {
    const back = execute('cd -', { dark: true, cwd: HOME, prev: [...HOME, 'games'] })
    expect(back.cwd).toEqual([...HOME, 'games'])
    expect(text(back)).toEqual(['~/games'])
  })

  it('refuses a file and a missing folder', () => {
    expect(text(execute('cd about.txt', home))).toEqual(['cd: not a directory: about.txt'])
    expect(text(execute('cd nope', home))).toEqual(['cd: no such file or directory: nope'])
    expect(execute('cd nope', home).cwd).toBeUndefined()
  })

  it('prints the working directory', () => {
    expect(text(execute('pwd', at('projects')))).toEqual(['/home/jackson/projects'])
  })

  it('lists relative to where it is', () => {
    expect(text(execute('ls', at('games')))).toEqual(['borderline  hivemind  slug.zone'])
  })
})

describe('cat', () => {
  it('prints a text file', () => {
    expect(text(execute('cat about.txt', home))[0]).toMatch(/^Jackson Wearn/)
  })

  it('prints a project file with its links', () => {
    const lines = text(execute('cat projects/infrastructure/k3s-cluster.md', home))
    const project = projects.find((p) => p.name === 'k3s-cluster')!
    expect(lines[0]).toBe('# k3s-cluster')
    expect(lines).toContain(project.blurb)
    expect(lines.join('\n')).toContain(project.source)
  })

  it('says why it cannot print a folder, a document or a missing file', () => {
    expect(text(execute('cat games', home))).toEqual(['cat: games: Is a directory'])
    expect(text(execute('cat resume.pdf', home))[0]).toMatch(/not a text file/)
    expect(text(execute('cat nope', home))).toEqual(['cat: nope: No such file or directory'])
  })
})

describe('open and running programs', () => {
  it('opens the window a file stands for', () => {
    expect(execute('open about.txt', home).effect).toEqual({ kind: 'open', app: 'about' })
    expect(execute('open resume.pdf', home).effect).toEqual({ kind: 'open', app: 'resume' })
    expect(execute('open contact.eml', home).effect).toEqual({ kind: 'open', app: 'contact' })
  })

  it('opens the window a folder stands for', () => {
    expect(execute('open games', home).effect).toEqual({ kind: 'open', app: 'games' })
    expect(execute('open projects', home).effect).toEqual({ kind: 'open', app: 'projects' })
    expect(execute('open trash', home).effect).toEqual({ kind: 'open', app: 'trash' })
  })

  it('opens a window by name from anywhere', () => {
    expect(execute('open work', at('games')).effect).toEqual({ kind: 'open', app: 'work' })
    expect(execute('open projects', at('games')).effect).toEqual({ kind: 'open', app: 'projects' })
  })

  it('opens a project file on its live site, or on Projects when it has none', () => {
    expect(execute('open projects/games/hivemind.md', home).effect).toEqual({
      kind: 'site',
      url: 'https://hivemind.jacksonwearn.com',
    })
    expect(execute('open projects/infrastructure/k3s-cluster.md', home).effect).toEqual({
      kind: 'open',
      app: 'projects',
    })
  })

  it('runs a program with ./ from its folder or by path', () => {
    expect(execute('./borderline', at('games')).effect).toEqual({
      kind: 'site',
      url: 'https://borderline.golf',
    })
    expect(execute('games/hivemind', home).effect).toEqual({
      kind: 'site',
      url: 'https://hivemind.jacksonwearn.com',
    })
    expect(execute('open slug.zone', at('games')).effect).toEqual({
      kind: 'site',
      url: 'https://slug-zone.pages.dev/',
    })
  })

  it('has a program for every game in the project list, and no others', () => {
    const games = projects.filter((p) => p.category === 'games' && p.url)
    const row = text(execute('ls -1', at('games')))
    expect(row).toHaveLength(games.length)
    for (const game of games) {
      const name = game.source
        .split('/')
        .pop()!
        .replace(/-public$/, '')
      expect(execute(`./${name}`, at('games')).effect).toEqual({ kind: 'site', url: game.url })
    }
  })

  it('suggests ./ when a program is named without it', () => {
    expect(text(execute('borderline', at('games')))[0]).toContain('Did you mean ./borderline?')
  })

  it('refuses to run a file and to open something that is not there', () => {
    expect(text(execute('./about.txt', home))[0]).toMatch(/permission denied/)
    expect(text(execute('./nope', home))[0]).toMatch(/no such file/)
    const missing = execute('open nothing-here', home)
    expect(missing.effect).toBeUndefined()
    expect(text(missing)[0]).toMatch(/No such file or directory/)
  })
})

describe('the rest of the shell', () => {
  it.each([
    'ls',
    'cd',
    'pwd',
    'cat',
    'tree',
    'open',
    'theme',
    'clear',
    'about',
    'resume',
    'contact',
  ])('lists %s in help', (name) => {
    expect(text(execute('help', home)).join('\n')).toContain(name)
  })

  it('opens About, Resume and Contact by name', () => {
    expect(execute('resume', home).effect).toEqual({ kind: 'open', app: 'resume' })
    expect(execute('contact', home).effect).toEqual({ kind: 'open', app: 'contact' })
    expect(execute('about', home).effect).toEqual({ kind: 'open', app: 'about' })
  })

  it('draws a folder as a tree', () => {
    const rows = text(execute('tree games', home))
    expect(rows).toEqual(['games', '├── borderline', '├── hivemind', '└── slug.zone'])
  })

  it('echoes', () => {
    expect(text(execute('echo hello  there', home))).toEqual(['hello there'])
  })

  it('sets the theme it is told to, and toggles with no argument', () => {
    expect(execute('theme light', home).effect).toEqual({ kind: 'theme', dark: false })
    expect(execute('theme dark', { ...home, dark: false }).effect).toEqual({
      kind: 'theme',
      dark: true,
    })
    expect(execute('theme', home).effect).toEqual({ kind: 'theme', dark: false })
    expect(execute('theme', { ...home, dark: false }).effect).toEqual({ kind: 'theme', dark: true })
  })

  it('clears the screen', () => {
    expect(execute('clear', home).effect).toEqual({ kind: 'clear' })
  })

  it('refuses sudo with a joke and does nothing', () => {
    const result = execute('sudo make me a sandwich', home)
    expect(text(result).join(' ')).toMatch(/not in the sudoers file/)
    expect(result.effect).toBeUndefined()
  })

  it('reports an unknown command and ignores an empty line', () => {
    expect(text(execute('frobnicate', home))[0]).toMatch(/command not found/)
    expect(execute('   ', home)).toEqual({ lines: [] })
  })
})

// Tab completion, as zsh does it by default.
describe('complete', () => {
  const names = (before: string, ctx: Context = home) =>
    complete(before, ctx).matches.map((m) => m.label)
  const fill = (before: string, ctx: Context = home) => {
    const done = complete(before, ctx)
    return before.slice(0, done.start) + done.fill
  }

  it('finishes a lone command with a space', () => {
    expect(fill('ca')).toBe('cat ')
  })

  it('lists the commands that share a first letter, never sudo', () => {
    expect(names('c')).toEqual(['cat', 'cd', 'clear', 'contact'])
    expect(names('s')).toEqual([])
  })

  it('offers every command as a first word, and each one runs', () => {
    expect(names('')).toEqual([...COMMANDS].sort())
    for (const name of COMMANDS) {
      expect(text(execute(name, home)).join(' ')).not.toMatch(/command not found/)
    }
  })

  it('describes Tab in help', () => {
    expect(text(execute('help', home)).join('\n')).toMatch(/^Tab /m)
  })

  it('ends a folder with a slash and goes on into it', () => {
    expect(fill('cd p')).toBe('cd projects/')
    expect(fill('cd projects/in')).toBe('cd projects/infrastructure/')
  })

  it('lists only folders after cd', () => {
    expect(names('cd ')).toEqual(['games/', 'projects/', 'trash/'])
    expect(names('cd ', at('games'))).toEqual([])
  })

  it('lists folders, files and programs after ls, cat and tree', () => {
    expect(names('ls ')).toEqual([
      'about.txt',
      'contact.eml',
      'games/',
      'projects/',
      'resume.pdf',
      'trash/',
    ])
    expect(names('tree ', at('games'))).toEqual(['borderline', 'hivemind', 'slug.zone'])
    expect(names('cat projects/infrastructure/a')).toEqual([
      'agent-hub.md',
      'alert-agent.md',
      'ansible-runner.md',
    ])
  })

  it('fills in only the letters every match shares', () => {
    expect(fill('cat projects/infrastructure/a')).toBe('cat projects/infrastructure/a')
    expect(fill('cat projects/infrastructure/ag')).toBe('cat projects/infrastructure/agent-hub.md ')
  })

  it('adds window names after open, without repeating a folder or file', () => {
    expect(fill('open re')).toBe('open resume')
    expect(names('open re')).toEqual(['resume', 'resume.pdf'])
    expect(names('open ')).toContain('browser')
    expect(names('open g')).toEqual(['games/'])
    expect(names('open projects/')).not.toContain('browser')
  })

  it('completes a program by path', () => {
    expect(fill('./h', at('games'))).toBe('./hivemind ')
    expect(complete('./b', at('games')).matches[0].kind).toBe('exec')
    expect(names('./')).toEqual(['games/', 'projects/', 'trash/'])
  })

  it('offers dark and light after theme and nothing for other commands', () => {
    expect(names('theme ')).toEqual(['dark', 'light'])
    expect(names('theme dark ')).toEqual([])
    expect(names('echo hi')).toEqual([])
    expect(names('echo ')).toEqual([])
    expect(names('cd projects ')).toEqual([])
  })

  it('handles ~ and .. and paths from elsewhere', () => {
    expect(fill('cd ..', at('games'))).toBe('cd ../')
    expect(fill('cd ~')).toBe('cd ~/')
    expect(fill('cd ~/pro', at('games'))).toBe('cd ~/projects/')
    expect(fill('cat ../about', at('games'))).toBe('cat ../about.txt ')
  })

  it('shows dotfiles only for a word that starts with a dot', () => {
    expect(fill('cat .')).toBe('cat .plan ')
    expect(names('cat ')).not.toContain('.plan')
  })

  it('matches case-sensitively', () => {
    expect(names('cd P')).toEqual([])
    expect(names('CD ')).toEqual(['games/', 'projects/', 'trash/'])
  })

  it('completes the word before the caret and reports where it starts', () => {
    expect(complete('cd p', home).start).toBe(3)
    expect(complete('cd p', home).matches[0].insert).toBe('projects/')
  })
})

// JAW-70 / the captain's ask: a wrapped help description looked like a new command.
// Each row keeps its command as a 24-character column apart from the description,
// so the description can wrap in its own column.
describe('help columns', () => {
  it('gives each row its command as a 24-character column, apart from the description', () => {
    const rows = execute('help', home).lines
    expect(rows).toHaveLength(12)
    for (const row of rows) {
      expect(row).toHaveLength(2)
      expect(row[0].col).toBe(24)
      expect(plain([row[0]])).toHaveLength(24)
      expect(row[1].col).toBeUndefined()
    }
    expect(plain(rows[0])).toBe(
      'ls [-1aFhlrt] [path]    list a folder (blue is a folder, green is a program)',
    )
  })
})
