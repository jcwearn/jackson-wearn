import { siteShortcuts } from './apps'
import type { AppId } from './windowManager'

export type Effect =
  | { kind: 'open'; app: AppId }
  | { kind: 'site'; url: string }
  | { kind: 'theme'; dark: boolean }
  | { kind: 'clear' }

export type Result = { lines: string[]; effect?: Effect }

// What `open` and `ls` know about. A new desktop app is one entry here.
const targets: { name: string; app?: AppId; url?: string }[] = [
  { name: 'about', app: 'about' },
  { name: 'work', app: 'work' },
  { name: 'projects', app: 'projects' },
  { name: 'resume', app: 'resume' },
  { name: 'contact', app: 'contact' },
  { name: 'browser', app: 'browser' },
  { name: 'trash', app: 'trash' },
  ...siteShortcuts.map((s) => ({ name: s.id, url: s.url })),
]

export const welcome = ['jwOS 1.0 — type help to see what this terminal can do.']

const help = [
  'help             list commands',
  'whoami           who is this',
  'about            open the About window',
  'ls               list what is on the desktop',
  'open <name>      open a window or a site, e.g. open projects',
  'resume           open the resume',
  'contact          open the contact form',
  'theme [dark|light]  switch the desktop theme',
  'clear            clear this screen',
]

export function execute(line: string, dark: boolean): Result {
  const [command = '', ...args] = line.trim().split(/\s+/)

  switch (command.toLowerCase()) {
    case '':
      return { lines: [] }
    case 'help':
      return { lines: help }
    case 'whoami':
      return {
        lines: [
          'jackson — senior software engineer, backend & infrastructure.',
          'Atlanta, GA. Mostly Go, on Kubernetes.',
        ],
      }
    case 'about':
      return { lines: ['Opening About…'], effect: { kind: 'open', app: 'about' } }
    case 'ls':
      return { lines: [targets.map((t) => t.name).join('  ')] }
    case 'open': {
      const name = args[0]?.toLowerCase().replace(/\/$/, '')
      if (!name) return { lines: ['usage: open <name>. Try ls for the names.'] }
      const target = targets.find((t) => t.name === name)
      if (!target) return { lines: [`open: no such thing: ${args[0]}. Try ls.`] }
      if (target.app) {
        return { lines: [`Opening ${target.name}…`], effect: { kind: 'open', app: target.app } }
      }
      return { lines: [`Opening ${target.name}…`], effect: { kind: 'site', url: target.url! } }
    }
    case 'resume':
      return { lines: ['Opening the resume…'], effect: { kind: 'open', app: 'resume' } }
    case 'contact':
      return { lines: ['Opening the contact form…'], effect: { kind: 'open', app: 'contact' } }
    case 'theme': {
      const wanted = args[0]?.toLowerCase()
      if (wanted === 'dark' || wanted === 'light') {
        return { lines: [`Theme: ${wanted}.`], effect: { kind: 'theme', dark: wanted === 'dark' } }
      }
      if (wanted) return { lines: ['usage: theme [dark|light]'] }
      return {
        lines: [`Theme: ${dark ? 'light' : 'dark'}.`],
        effect: { kind: 'theme', dark: !dark },
      }
    }
    case 'clear':
      return { lines: [], effect: { kind: 'clear' } }
    case 'sudo':
      return { lines: ['jackson is not in the sudoers file. This incident will be reported.'] }
    default:
      return { lines: [`${command}: command not found. Try help.`] }
  }
}
