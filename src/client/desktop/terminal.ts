import { type FileLine, type FsNode, HOME, KEY_COL, display, lookup, resolve } from './terminalFs'
import type { AppId } from './windowManager'

export type Effect =
  | { kind: 'open'; app: AppId }
  | { kind: 'site'; url: string }
  | { kind: 'theme'; dark: boolean }
  | { kind: 'clear' }

/** A run of text with a meaning: folders are blue, programs green, like a real ls. */
export type Seg = {
  text: string
  kind?: 'dir' | 'exec' | 'muted' | 'error'
  /** A first column this many characters wide: the rest of the line wraps beside it. */
  col?: number
  /** A name that never breaks across lines. */
  whole?: boolean
}
export type Line = Seg[]

export type Context = { dark: boolean; cwd: string[]; prev: string[] }
export type Result = { lines: Line[]; effect?: Effect; cwd?: string[]; prev?: string[] }

const text = (...lines: string[]): Line[] => lines.map((t) => [{ text: t }])
const error = (t: string): Line[] => [[{ text: t, kind: 'error' }]]

/** What a Line says, without colour. For tests and screen readers' sake. */
export const plain = (line: Line) =>
  line.map((s) => (s.col ? s.text.padEnd(s.col) : s.text)).join('')

export const prompt = (cwd: string[]) => `jackson@jwos:${display(cwd)}$`

export const welcome: Line[] = text(
  'jwOS 1.0 — a small shell. Try: ls, cd projects, cat about.txt, or help.',
)

/**
 * What `help` prints, with the commands each row introduces. Tab offers those
 * commands as a first word, so a command added here is both documented and completed.
 */
const helpRows: { commands: string[]; usage: string; text: string }[] = [
  {
    commands: ['ls'],
    usage: 'ls [-1aFhlrt] [path]',
    text: 'list a folder (blue is a folder, green is a program)',
  },
  {
    commands: ['cd'],
    usage: 'cd [path]',
    text: 'change folder; cd alone goes home, cd - goes back',
  },
  { commands: ['pwd'], usage: 'pwd', text: 'print the current folder' },
  { commands: ['cat'], usage: 'cat <file>', text: 'print a file' },
  { commands: ['tree'], usage: 'tree [path]', text: 'draw a folder and everything in it' },
  {
    commands: ['open'],
    usage: 'open <path|name>',
    text: 'open a file or folder in a window, e.g. open projects',
  },
  {
    commands: [],
    usage: './<program>',
    text: 'run a program, e.g. cd games, then ./borderline',
  },
  {
    commands: ['about', 'resume', 'contact'],
    usage: 'about, resume, contact',
    text: 'open those windows',
  },
  { commands: ['whoami', 'uname', 'echo'], usage: 'whoami, uname, echo', text: 'the usual' },
  { commands: ['theme'], usage: 'theme [dark|light]', text: 'switch the desktop theme' },
  { commands: ['clear'], usage: 'clear', text: 'clear this screen' },
  {
    commands: [],
    usage: 'Tab',
    text: 'complete a name; Tab again to step through the matches',
  },
]

/** Every command Tab offers as a first word. `sudo` is a joke, so it is left out. */
export const COMMANDS = ['help', ...helpRows.flatMap((row) => row.commands)]

/** pflag's usage column: the command stays whole and the description wraps beside it. */
export const HELP_COL = 24
const help: Line[] = helpRows.map((row) => [{ text: row.usage, col: HELP_COL }, { text: row.text }])

/** Window names `open` accepts when no file has that name. */
const windows: Record<string, AppId> = {
  about: 'about',
  work: 'work',
  projects: 'projects',
  games: 'games',
  resume: 'resume',
  contact: 'contact',
  browser: 'browser',
  trash: 'trash',
  terminal: 'terminal',
}

const plainFile = (l: FileLine) =>
  typeof l === 'string' ? l : `${l.key}:`.padEnd(KEY_COL) + l.value

const fileLines = (lines: FileLine[]): Line[] =>
  lines.map((l): Line =>
    typeof l === 'string'
      ? [{ text: l }]
      : [{ text: `${l.key}:`, col: KEY_COL }, { text: l.value }],
  )

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const sizeOf = (node: FsNode) =>
  node.kind === 'dir'
    ? 4096
    : node.kind === 'exec'
      ? 16384
      : (node.text?.map(plainFile).join('\n').length ?? 8192)

const humanSize = (bytes: number) =>
  bytes < 1024 ? `${bytes}B` : `${(bytes / 1024).toFixed(bytes < 10240 ? 1 : 0)}K`

const dateOf = (ms: number) => {
  const d = new Date(ms)
  const two = (n: number) => String(n).padStart(2, '0')
  return `${MONTHS[d.getUTCMonth()]} ${String(d.getUTCDate()).padStart(2)} ${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`
}

const kindOf = (node: FsNode): Seg['kind'] =>
  node.kind === 'dir' ? 'dir' : node.kind === 'exec' ? 'exec' : undefined

type Entry = { name: string; node: FsNode }

type LsFlags = {
  all: boolean
  long: boolean
  one: boolean
  classify: boolean
  human: boolean
  reverse: boolean
  time: boolean
}

function ls(args: string[], ctx: Context): Line[] {
  const flags: LsFlags = {
    all: false,
    long: false,
    one: false,
    classify: false,
    human: false,
    reverse: false,
    time: false,
  }
  const letters: Record<string, keyof LsFlags> = {
    a: 'all',
    l: 'long',
    '1': 'one',
    F: 'classify',
    h: 'human',
    r: 'reverse',
    t: 'time',
  }
  const operands: string[] = []
  for (const arg of args) {
    if (arg === '--' || !arg.startsWith('-') || arg === '-') {
      operands.push(arg)
      continue
    }
    for (const letter of arg.slice(1)) {
      if (!letters[letter]) {
        return [
          ...error(`ls: invalid option -- '${letter}'`),
          ...text('usage: ls [-1aFhlrt] [file ...]'),
        ]
      }
      flags[letters[letter]] = true
    }
  }

  const sorted = (entries: Entry[]) => {
    const key = (e: Entry) => e.name.replace(/^\./, '').toLowerCase()
    const out = [...entries].sort((a, b) =>
      flags.time && a.node.mtime !== b.node.mtime
        ? b.node.mtime - a.node.mtime
        : key(a).localeCompare(key(b)),
    )
    return flags.reverse ? out.reverse() : out
  }

  const nameSeg = (e: Entry): Seg => ({
    whole: true,
    text:
      e.name +
      (flags.classify ? (e.node.kind === 'dir' ? '/' : e.node.kind === 'exec' ? '*' : '') : ''),
    kind: kindOf(e.node),
  })

  const render = (entries: Entry[], header: boolean): Line[] => {
    if (!flags.long) {
      if (flags.one) return entries.map((e) => [nameSeg(e)])
      return entries.length
        ? [entries.flatMap((e, i) => (i ? [{ text: '  ' }, nameSeg(e)] : [nameSeg(e)]))]
        : []
    }
    const sizes = entries.map((e) =>
      flags.human ? humanSize(sizeOf(e.node)) : String(sizeOf(e.node)),
    )
    const width = Math.max(...sizes.map((s) => s.length), 1)
    const rows = entries.map((e, i): Line => {
      const dirs =
        e.node.kind === 'dir'
          ? Object.values(e.node.children).filter((c) => c.kind === 'dir').length + 2
          : 1
      const perms =
        e.node.kind === 'dir' ? 'drwxr-xr-x' : e.node.kind === 'exec' ? '-rwxr-xr-x' : '-rw-r--r--'
      return [
        {
          text: `${perms}  ${dirs} jackson  staff  ${sizes[i].padStart(width)} ${dateOf(e.node.mtime)} `,
        },
        nameSeg(e),
      ]
    })
    const blocks = Math.ceil(entries.reduce((sum, e) => sum + sizeOf(e.node), 0) / 1024)
    return header ? [text(`total ${blocks}`)[0], ...rows] : rows
  }

  const targets = operands.length ? operands : ['.']
  const files: Entry[] = []
  const dirs: { arg: string; entries: Entry[] }[] = []
  const lines: Line[] = []
  for (const arg of targets) {
    const path = resolve(ctx.cwd, arg)
    const node = lookup(path)
    if (!node) {
      lines.push(...error(`ls: ${arg}: No such file or directory`))
    } else if (node.kind !== 'dir') {
      files.push({ name: arg, node })
    } else {
      const entries: Entry[] = Object.entries(node.children).map(([name, child]) => ({
        name,
        node: child,
      }))
      const shown = flags.all
        ? [{ name: '.', node }, { name: '..', node: lookup(path.slice(0, -1)) ?? node }, ...entries]
        : entries.filter((e) => !e.name.startsWith('.'))
      dirs.push({ arg, entries: shown })
    }
  }

  // Errors first, then files, then each folder, as ls does.
  if (files.length) lines.push(...render(sorted(files), false))
  dirs.forEach(({ arg, entries }, i) => {
    if (files.length || i > 0) lines.push([])
    if (targets.length > 1) lines.push(...text(`${arg}:`))
    // . and .. keep their place at the top, as in a real listing.
    const dots = entries.filter((e) => e.name === '.' || e.name === '..')
    const rest = sorted(entries.filter((e) => e.name !== '.' && e.name !== '..'))
    lines.push(...render([...dots, ...rest], true))
  })
  return lines
}

function cd(args: string[], ctx: Context): Result {
  const typed = args[0]
  let path: string[]
  if (!typed || typed === '~') path = [...HOME]
  else if (typed === '-') path = ctx.prev
  else path = resolve(ctx.cwd, typed)

  const node = lookup(path)
  if (!node) return { lines: error(`cd: no such file or directory: ${typed}`) }
  if (node.kind !== 'dir') return { lines: error(`cd: not a directory: ${typed}`) }
  return {
    lines: typed === '-' ? text(display(path)) : [],
    cwd: path,
    prev: ctx.cwd,
  }
}

function cat(args: string[], ctx: Context): Line[] {
  if (!args.length) return error('usage: cat <file>')
  return args.flatMap((arg) => {
    const node = lookup(resolve(ctx.cwd, arg))
    if (!node) return error(`cat: ${arg}: No such file or directory`)
    if (node.kind === 'dir') return error(`cat: ${arg}: Is a directory`)
    if (node.kind === 'exec' || !node.text) {
      return error(`cat: ${arg}: not a text file. Try open ${arg}`)
    }
    return fileLines(node.text)
  })
}

function tree(args: string[], ctx: Context): Line[] {
  const arg = args[0] ?? '.'
  const node = lookup(resolve(ctx.cwd, arg))
  if (!node) return error(`tree: ${arg}: No such file or directory`)
  const out: Line[] = [[{ text: arg, kind: kindOf(node) }]]
  const walk = (dir: FsNode, prefix: string) => {
    if (dir.kind !== 'dir') return
    const names = Object.keys(dir.children)
      .filter((n) => !n.startsWith('.'))
      .sort()
    names.forEach((name, i) => {
      const last = i === names.length - 1
      const child = dir.children[name]
      out.push([
        { text: `${prefix}${last ? '└── ' : '├── '}` },
        { text: name, kind: kindOf(child) },
      ])
      walk(child, `${prefix}${last ? '    ' : '│   '}`)
    })
  }
  walk(node, '')
  return out
}

const launch = (name: string, effect: Effect): Result => ({
  lines: text(`Opening ${name}…`),
  effect,
})

function open(args: string[], ctx: Context): Result {
  const typed = args[0]
  if (!typed) return { lines: error('usage: open <path|name>. Try ls for what is here.') }

  const node = lookup(resolve(ctx.cwd, typed))
  if (node?.kind === 'exec') return launch(typed, node.run)
  if (node?.kind === 'file') {
    if (node.opens) return launch(typed, node.opens)
    return { lines: fileLines(node.text ?? []) }
  }
  if (node?.kind === 'dir') {
    if (node.opens) return launch(typed, { kind: 'open', app: node.opens })
    return { lines: error(`open: ${typed}: is a folder. Try cd ${typed}, then ls.`) }
  }

  const app = windows[typed.toLowerCase().replace(/\/$/, '')]
  if (app) return launch(typed, { kind: 'open', app })
  return { lines: error(`open: ${typed}: No such file or directory. Try ls.`) }
}

/** Run a program by path, as ./borderline does. */
function run(command: string, ctx: Context): Result {
  const node = lookup(resolve(ctx.cwd, command))
  if (!node) return { lines: error(`zsh: no such file or directory: ${command}`) }
  if (node.kind !== 'exec') return { lines: error(`zsh: permission denied: ${command}`) }
  return launch(command.replace(/^.*\//, ''), node.run)
}

export function execute(line: string, ctx: Context): Result {
  const [command = '', ...args] = line.trim().split(/\s+/)
  const name = command.toLowerCase()

  if (command.includes('/')) return run(command, ctx)

  switch (name) {
    case '':
      return { lines: [] }
    case 'help':
      return { lines: help }
    case 'whoami':
      return {
        lines: text(
          'jackson — senior software engineer, backend & infrastructure.',
          'Atlanta, GA. Mostly Go, on Kubernetes.',
        ),
      }
    case 'uname':
      return { lines: text('jwOS') }
    case 'echo':
      return { lines: text(args.join(' ')) }
    case 'pwd':
      return { lines: text(`/${ctx.cwd.join('/')}`) }
    case 'ls':
      return { lines: ls(args, ctx) }
    case 'cd':
      return cd(args, ctx)
    case 'cat':
      return { lines: cat(args, ctx) }
    case 'tree':
      return { lines: tree(args, ctx) }
    case 'open':
      return open(args, ctx)
    case 'about':
      return launch('About', { kind: 'open', app: 'about' })
    case 'resume':
      return launch('the resume', { kind: 'open', app: 'resume' })
    case 'contact':
      return launch('the contact form', { kind: 'open', app: 'contact' })
    case 'theme': {
      const wanted = args[0]?.toLowerCase()
      if (wanted === 'dark' || wanted === 'light') {
        return {
          lines: text(`Theme: ${wanted}.`),
          effect: { kind: 'theme', dark: wanted === 'dark' },
        }
      }
      if (wanted) return { lines: text('usage: theme [dark|light]') }
      return {
        lines: text(`Theme: ${ctx.dark ? 'light' : 'dark'}.`),
        effect: { kind: 'theme', dark: !ctx.dark },
      }
    }
    case 'clear':
      return { lines: [], effect: { kind: 'clear' } }
    case 'sudo':
      return { lines: text('jackson is not in the sudoers file. This incident will be reported.') }
    default: {
      const here = lookup(ctx.cwd)
      const hint =
        here?.kind === 'dir' && here.children[command]?.kind === 'exec'
          ? ` Did you mean ./${command}?`
          : ' Try help.'
      return { lines: error(`zsh: command not found: ${command}.${hint}`) }
    }
  }
}

/** One thing Tab can put in place of the word being completed. */
export type Completion = {
  /** What replaces the word: a folder ends with `/`, anything else with a space. */
  insert: string
  /** How the list and the status name it: the last path part, without the space. */
  label: string
  kind?: 'dir' | 'exec'
}

const commonPrefix = (names: string[]) =>
  names.reduce((prefix, name) => {
    let i = 0
    while (i < prefix.length && prefix[i] === name[i]) i++
    return prefix.slice(0, i)
  })

/** What `before` (the line up to the caret) can be completed to, as zsh does by default. */
export function complete(
  before: string,
  ctx: Context,
): { start: number; matches: Completion[]; fill: string } {
  const word = before.slice(before.search(/\S*$/))
  const start = before.length - word.length
  const earlier = before.slice(0, start).trim().split(/\s+/).filter(Boolean)
  const none = { start, matches: [], fill: word }

  const named = (names: string[], kind?: Completion['kind']): Completion[] =>
    names.filter((n) => n.startsWith(word)).map((n) => ({ insert: `${n} `, label: n, kind }))

  let matches: Completion[]
  if (earlier.length === 0 && !word.includes('/')) {
    matches = named([...COMMANDS])
  } else {
    const command = earlier[0]?.toLowerCase()
    const kinds = new Set<FsNode['kind']>(['dir', 'exec'])
    if (earlier.length > 0) {
      if (command === 'cd') {
        if (earlier.length > 1) return none
        kinds.delete('exec')
      } else if (command === 'theme') {
        return earlier.length > 1 ? none : { start, matches: named(['dark', 'light']), fill: word }
      } else if (
        command === 'ls' ||
        command === 'cat' ||
        command === 'tree' ||
        command === 'open'
      ) {
        kinds.add('file')
      } else {
        return none
      }
    }

    const slash = word.lastIndexOf('/') + 1
    const folder = word.slice(0, slash)
    const base = word.slice(slash)
    const node = lookup(resolve(ctx.cwd, folder))
    matches = []
    if (!folder && (base === '~' || base === '..')) {
      matches.push({ insert: `${base}/`, label: `${base}/`, kind: 'dir' })
    } else if (node?.kind === 'dir') {
      for (const [name, child] of Object.entries(node.children)) {
        if (!name.startsWith(base) || !kinds.has(child.kind)) continue
        // Dotfiles stay out of the way until the word starts with a dot.
        if (name.startsWith('.') && !base.startsWith('.')) continue
        matches.push(
          child.kind === 'dir'
            ? { insert: `${folder}${name}/`, label: `${name}/`, kind: 'dir' }
            : {
                insert: `${folder}${name} `,
                label: name,
                kind: child.kind === 'exec' ? 'exec' : undefined,
              },
        )
      }
      if (command === 'open' && !folder) {
        const taken = new Set(Object.keys(node.children))
        matches.push(...named(Object.keys(windows).filter((w) => !taken.has(w))))
      }
    }
  }

  matches.sort((a, b) => (a.label < b.label ? -1 : a.label > b.label ? 1 : 0))
  // The longest run every match shares: what Tab fills in before it lists anything.
  return {
    start,
    matches,
    fill: matches.length ? commonPrefix(matches.map((m) => m.insert)) : word,
  }
}
