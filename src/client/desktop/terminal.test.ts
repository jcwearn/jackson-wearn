import { describe, expect, it } from 'vitest'
import { execute } from './terminal'

// The command list is the one in the brief for the Terminal window.
describe('terminal', () => {
  it.each(['help', 'whoami', 'about', 'ls', 'open', 'resume', 'contact', 'theme', 'clear'])(
    'lists %s in help',
    (name) => {
      expect(execute('help', true).lines.join('\n')).toContain(name)
    },
  )

  it('opens windows by name', () => {
    expect(execute('open projects', true).effect).toEqual({ kind: 'open', app: 'projects' })
    expect(execute('resume', true).effect).toEqual({ kind: 'open', app: 'resume' })
    expect(execute('contact', true).effect).toEqual({ kind: 'open', app: 'contact' })
    expect(execute('about', true).effect).toEqual({ kind: 'open', app: 'about' })
  })

  it('opens live sites by name', () => {
    expect(execute('open hivemind', true).effect).toEqual({
      kind: 'site',
      url: 'https://hivemind.jacksonwearn.com',
    })
  })

  it('lists every name that open accepts', () => {
    const [listing] = execute('ls', true).lines
    for (const name of ['projects', 'resume', 'contact', 'borderline', 'hivemind', 'clock']) {
      expect(listing.split(/\s+/)).toContain(name)
      expect(execute(`open ${name}`, true).effect).toBeDefined()
    }
  })

  it('says so when there is nothing by that name', () => {
    const result = execute('open nothing-here', true)
    expect(result.effect).toBeUndefined()
    expect(result.lines[0]).toMatch(/no such thing/)
  })

  it('sets the theme it is told to, and toggles with no argument', () => {
    expect(execute('theme light', true).effect).toEqual({ kind: 'theme', dark: false })
    expect(execute('theme dark', false).effect).toEqual({ kind: 'theme', dark: true })
    expect(execute('theme', true).effect).toEqual({ kind: 'theme', dark: false })
    expect(execute('theme', false).effect).toEqual({ kind: 'theme', dark: true })
  })

  it('clears the screen', () => {
    expect(execute('clear', true).effect).toEqual({ kind: 'clear' })
  })

  it('refuses sudo with a joke and does nothing', () => {
    const result = execute('sudo make me a sandwich', true)
    expect(result.lines.join(' ')).toMatch(/not in the sudoers file/)
    expect(result.effect).toBeUndefined()
  })

  it('reports an unknown command and ignores an empty line', () => {
    expect(execute('frobnicate', true).lines[0]).toMatch(/command not found/)
    expect(execute('   ', true)).toEqual({ lines: [] })
  })
})
