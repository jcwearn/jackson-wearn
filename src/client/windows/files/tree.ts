import { type Category, type Project, categories, projects } from '../../content/projects'
import { HOME, display, repoName } from '../../desktop/terminalFs'

// What the Projects window lists, as pure functions of the content module. The
// paths in its bottom bar are the terminal's: `cat` there reads the same project.

/** A folder, the featured projects, or everything built with one technology. */
export type Place = 'root' | 'featured' | Category | `tag:${string}`

export type Row = { kind: 'folder'; id: Category } | { kind: 'file'; id: string; level: 1 | 2 }

/** Technologies used by this many projects or more get a place in the sidebar. */
const COMMON = 3

export const folders = categories.map((c) => c.id)
const isFolder = (place: string): place is Category => folders.includes(place as Category)

const counts = new Map<string, number>()
for (const tag of projects.flatMap((p) => p.tags)) counts.set(tag, (counts.get(tag) ?? 0) + 1)

export const commonTags = [...counts]
  .filter(([, n]) => n >= COMMON)
  .sort(([a, n], [b, m]) => m - n || a.localeCompare(b))
  .map(([tag]) => tag)

export function filesIn(place: Place): Project[] {
  if (place === 'root') return projects
  if (place === 'featured') return projects.filter((p) => p.featured)
  if (isFolder(place)) return projects.filter((p) => p.category === place)
  return projects.filter((p) => p.tags.includes(place.slice('tag:'.length)))
}

/** Names, technologies and folders whose words start with the query: "go" finds Go, not MongoDB. */
export function search(query: string): Project[] {
  const words = (text: string) => text.toLowerCase().split(/[\s-]+/)
  const wanted = words(query.trim()).join(' ')
  const found = (text: string) => ` ${words(text).join(' ')}`.includes(` ${wanted}`)
  return projects.filter((p) => [p.name, ...p.tags, folderOf(p.category).label].some(found))
}

export const folderOf = (id: Category) => categories.find((c) => c.id === id)!

export const titleOf = (place: Place): string =>
  place === 'root'
    ? 'Projects'
    : place === 'featured'
      ? 'Selected work'
      : isFolder(place)
        ? folderOf(place).label
        : place.slice('tag:'.length)

/** The rows of a list. Only the root has folders; everywhere else is files. */
export function rowsOf(place: Place, query: string, closed: ReadonlySet<Category>): Row[] {
  const files = (list: Project[], level: 1 | 2): Row[] =>
    list.map((p) => ({ kind: 'file', id: p.source, level }))
  if (query.trim()) return files(search(query), 1)
  if (place !== 'root') return files(filesIn(place), 1)
  return folders.flatMap((id) => [
    { kind: 'folder' as const, id },
    ...(closed.has(id) ? [] : files(filesIn(id), 2)),
  ])
}

export const kindOf = (p: Project) =>
  p.category === 'games' ? 'Game' : p.url ? 'Website' : 'Repository'

/** Where the terminal finds it. */
export const pathOf = (place: Place, project?: Project): string =>
  display([
    ...HOME,
    'projects',
    ...(project
      ? [project.category, `${repoName(project.source)}.md`]
      : isFolder(place)
        ? [place]
        : []),
  ])

export const plural = (n: number) => `${n} ${n === 1 ? 'project' : 'projects'}`
