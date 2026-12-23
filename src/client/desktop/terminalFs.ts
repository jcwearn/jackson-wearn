import { projects, categories } from '../content/projects'
import type { Effect } from './terminal'
import type { AppId } from './windowManager'

// The terminal's pretend disk. Folders hold more folders and files; a file may
// open a window, and a program (green in `ls`) launches a site. Everything that
// has a window or a live site on the desktop is reachable from here, which is
// what lets the terminal be explored with cd and ls instead of memorised.

/** A line of a file: plain text, or a field whose value wraps beside its key. */
export type FileLine = string | { key: string; value: string }

/** The key column of a field, wide enough for `source:` and a space. */
export const KEY_COL = 8

export type FsNode =
  | { kind: 'dir'; children: Record<string, FsNode>; mtime: number; opens?: AppId }
  | { kind: 'file'; text?: FileLine[]; mtime: number; opens?: Effect }
  | { kind: 'exec'; run: Effect; mtime: number }

/** Fixed dates, so `ls -l` and `ls -t` give the same answer every day. */
const at = (iso: string) => Date.parse(`${iso}Z`)

export const HOME = ['home', 'jackson']

export const repoName = (source: string) =>
  source
    .split('/')
    .pop()!
    .replace(/-public$/, '')

const projectFile = (p: (typeof projects)[number]): FsNode => ({
  kind: 'file',
  mtime: at('2026-02-10T09:30'),
  opens: p.url ? { kind: 'site', url: p.url } : { kind: 'open', app: 'projects' },
  text: [
    `# ${p.name}`,
    '',
    p.blurb,
    '',
    { key: 'tags', value: p.tags.join(', ') },
    ...(p.url ? [{ key: 'site', value: p.url }] : []),
    { key: 'source', value: p.source },
  ],
})

const projectsDir = (): FsNode => ({
  kind: 'dir',
  mtime: at('2026-02-10T09:30'),
  opens: 'projects',
  children: Object.fromEntries(
    categories.map((c) => [
      c.id,
      {
        kind: 'dir' as const,
        mtime: at('2026-02-10T09:30'),
        children: Object.fromEntries(
          projects
            .filter((p) => p.category === c.id)
            .map((p) => [`${repoName(p.source)}.md`, projectFile(p)]),
        ),
      },
    ]),
  ),
})

const gamesDir = (): FsNode => ({
  kind: 'dir',
  mtime: at('2026-03-02T18:05'),
  opens: 'games',
  children: Object.fromEntries(
    projects
      .filter((p) => p.category === 'games' && p.url)
      .map((p) => [
        repoName(p.source),
        {
          kind: 'exec' as const,
          mtime: at('2026-03-02T18:05'),
          run: { kind: 'site', url: p.url! },
        },
      ]),
  ),
})

const home = (): FsNode => ({
  kind: 'dir',
  mtime: at('2026-03-14T10:20'),
  children: {
    'about.txt': {
      kind: 'file',
      mtime: at('2026-03-14T10:20'),
      opens: { kind: 'open', app: 'about' },
      text: [
        'Jackson Wearn — senior software engineer, backend & infrastructure.',
        'Atlanta, GA. Mostly Go, on Kubernetes. Off the clock: bikes, trails, board games.',
      ],
    },
    'resume.pdf': {
      kind: 'file',
      mtime: at('2026-01-20T08:00'),
      opens: { kind: 'open', app: 'resume' },
    },
    'contact.eml': {
      kind: 'file',
      mtime: at('2025-12-01T12:00'),
      opens: { kind: 'open', app: 'contact' },
      text: ['To: Jackson Wearn', 'Subject: hello', '', 'Run open contact.eml for the form.'],
    },
    '.plan': {
      kind: 'file',
      mtime: at('2025-11-05T07:15'),
      text: ['Ship small things. Keep the cluster boring.'],
    },
    games: gamesDir(),
    projects: projectsDir(),
    trash: { kind: 'dir', mtime: at('2025-10-01T00:00'), opens: 'trash', children: {} },
  },
})

export const root: FsNode = {
  kind: 'dir',
  mtime: at('2025-10-01T00:00'),
  children: { home: { kind: 'dir', mtime: at('2025-10-01T00:00'), children: { jackson: home() } } },
}

/** The node at an absolute path, or undefined. */
export function lookup(path: string[]): FsNode | undefined {
  let node: FsNode | undefined = root
  for (const part of path) {
    if (node?.kind !== 'dir') return undefined
    node = Object.prototype.hasOwnProperty.call(node.children, part)
      ? node.children[part]
      : undefined
  }
  return node
}

/** An absolute path from what was typed, given the working directory. */
export function resolve(cwd: string[], typed: string): string[] {
  const tilde = typed === '~' || typed.startsWith('~/')
  const parts = tilde ? [...HOME] : typed.startsWith('/') ? [] : [...cwd]
  for (const part of typed.slice(tilde ? 1 : 0).split('/')) {
    if (part === '' || part === '.') continue
    if (part === '..') parts.pop()
    else parts.push(part)
  }
  return parts
}

/** How the prompt and `pwd`-style output show a path: home is `~`. */
export function display(path: string[]): string {
  const inHome = HOME.every((part, i) => path[i] === part)
  if (inHome) return ['~', ...path.slice(HOME.length)].join('/')
  return `/${path.join('/')}`
}
