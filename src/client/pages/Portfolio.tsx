import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  IoChevronBack,
  IoChevronForward,
  IoGrid,
  IoList,
  IoPricetagOutline,
  IoStar,
} from 'react-icons/io5'
import { type Category, projects } from '../content/projects'
import { useOptionalDesktop } from '../desktop/desktopContext'
import { FileIcon, FolderIcon } from '../windows/files/FileIcon'
import { FolderPreview, ProjectPreview } from '../windows/files/Preview'
import {
  type Place,
  type Row,
  commonTags,
  filesIn,
  folderOf,
  kindOf,
  pathOf,
  plural,
  rowsOf,
  titleOf,
} from '../windows/files/tree'
import '../windows/files/files.css'

type View = 'list' | 'icons'

const bySource = new Map(projects.map((p) => [p.source, p]))
const places: Place[] = ['root', 'featured', ...commonTags.map((t): Place => `tag:${t}`)]

/** The one full project list, as a file browser. Shown in the Projects window at /portfolio. */
const Portfolio: React.FC = () => {
  const desktop = useOptionalDesktop()
  const [view, setView] = useState<View>('list')
  const [trail, setTrail] = useState<{ places: Place[]; at: number }>({ places: ['root'], at: 0 })
  const [query, setQuery] = useState('')
  const [closed, setClosed] = useState<ReadonlySet<Category>>(new Set())
  const [picked, setPicked] = useState<string | undefined>(projects[0].source)
  const list = useRef<HTMLDivElement>(null)
  const refocus = useRef(false)
  const pressed = useRef<string | undefined>(undefined)
  const leaving = useRef<HTMLButtonElement | null>(null)
  // Counts clicks on files, so that clicking the picked one plays its preview again.
  const [plays, setPlays] = useState(0)
  const [heard, setHeard] = useState<object | null>(null)

  const place = trail.places[trail.at]
  const searching = query.trim() !== ''
  const atFolders = view === 'icons' && place === 'root' && !searching
  // Icons stand for what is in one folder, so the root there is only its folders.
  const rows = rowsOf(place, query, closed).filter((r) => !atFolders || r.kind === 'folder')
  // What was picked can leave the list: its folder closed, or a search passed it by.
  // The first project leads when it is there. Among folder icons nothing is picked.
  const current =
    rows.find((r) => r.id === picked) ??
    (atFolders ? undefined : (rows.find((r) => r.id === projects[0].source) ?? rows[0]))
  const project = current?.kind === 'file' ? bySource.get(current.id) : undefined

  const visit = (to: Place, at?: number) => {
    setQuery('')
    // Going up leaves the folder you were in picked, as file browsers do.
    setPicked(view === 'icons' && to === 'root' ? place : undefined)
    setTrail((t) =>
      at !== undefined
        ? { ...t, at }
        : t.places[t.at] === to
          ? t
          : { places: [...t.places.slice(0, t.at + 1), to], at: t.at + 1 },
    )
  }
  const ask = desktop?.projectsAsk
  const asked = desktop?.projectsAsked
  if (ask && ask !== heard) {
    setHeard(ask)
    // Asked for where it already is, the window keeps what is picked.
    if (ask.place !== place || searching) visit(ask.place)
  }
  // Answered once, or a window closed and opened again would still go there.
  useEffect(() => {
    if (ask) asked?.()
  }, [ask, asked])

  /** Back and Forward: moves along the places already visited. */
  const travel = (at: number) => visit(trail.places[at], at)
  const toggle = (id: Category, open: boolean) =>
    setClosed((was) => {
      const next = new Set(was)
      if (open) next.delete(id)
      else next.add(id)
      return next
    })
  /** What a double click or Enter does: a file's first button, a folder's contents. */
  const openRow = (row: Row) => {
    if (row.kind === 'folder') {
      if (view === 'icons') visit(row.id)
      else toggle(row.id, closed.has(row.id))
      return
    }
    const { url, source } = bySource.get(row.id)!
    if (url && desktop) desktop.openSite(url)
    else window.open(url ?? source, '_blank', 'noopener,noreferrer')
  }

  // On the row the keyboard is at: brings each new one into view, and focus with it.
  const atRow = useCallback((el: HTMLElement | null) => {
    const box = el?.parentElement
    if (!el || !box) return
    if (refocus.current) el.focus({ preventScroll: true })
    refocus.current = false
    const row = el.getBoundingClientRect()
    const area = box.getBoundingClientRect()
    if (row.bottom > area.bottom) box.scrollTop += row.bottom - area.bottom + 6
    else if (row.top < area.top) box.scrollTop -= area.top - row.top + 6
  }, [])

  // Back, Forward and the breadcrumb can disable or remove themselves when pressed, which would
  // leave the keyboard outside the window. The list's tab stop takes over.
  useLayoutEffect(() => {
    const button = leaving.current
    leaving.current = null
    if (!button || (button.isConnected && !button.disabled)) return
    list.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus({ preventScroll: true })
  })

  const pick = (row: Row) => {
    refocus.current = true
    setPicked(row.id)
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    const at = rows.findIndex((r) => r.id === current?.id)
    const step = (by: number) => pick(rows[Math.min(Math.max(at + by, 0), rows.length - 1)])
    const row = rows[at] as Row | undefined
    const keys: Record<string, () => void> = {
      Home: () => step(-rows.length),
      End: () => step(rows.length),
      Enter: () => {
        refocus.current = true
        openRow(row ?? rows[0])
      },
      Backspace: () => {
        if (place === 'root') return
        refocus.current = true
        visit('root')
      },
    }
    if (view === 'icons') {
      const tops = [...(list.current?.querySelectorAll<HTMLElement>('[role=option]') ?? [])].map(
        (el) => el.offsetTop,
      )
      const across = Math.max(tops.filter((t) => t === tops[0]).length, 1)
      keys.ArrowRight = () => step(1)
      keys.ArrowLeft = () => step(-1)
      keys.ArrowDown = () => step(at < 0 ? 1 : across)
      keys.ArrowUp = () => step(-across)
    } else {
      keys.ArrowDown = () => step(1)
      keys.ArrowUp = () => step(-1)
      keys.ArrowRight = () => {
        if (row?.kind !== 'folder') return
        if (closed.has(row.id)) toggle(row.id, true)
        else step(1)
      }
      keys.ArrowLeft = () => {
        if (row?.kind === 'folder') toggle(row.id, false)
        else if (project && place === 'root' && !searching) {
          pick({ kind: 'folder', id: project.category })
        }
      }
    }
    if (!keys[e.key] || rows.length === 0) return
    e.preventDefault()
    keys[e.key]()
  }

  const onRowClick = (row: Row, e: React.MouseEvent) => {
    // The second click of a double click may land on a row that the first one brought up.
    if (e.detail === 2) {
      if (row.kind === 'file' && pressed.current === row.id) openRow(row)
      return
    }
    pressed.current = row.id
    pick(row)
    if (row.kind === 'folder') openRow(row)
    else setPlays((n) => n + 1)
  }

  const label = searching ? 'Search results' : titleOf(place)
  const count = searching ? rows.length : filesIn(place).length

  return (
    <section className="jw-files" aria-label="Project files">
      <div className="jw-files-grid">
        <div className="jw-files-bar">
          <button
            type="button"
            aria-label="Back"
            disabled={trail.at === 0}
            onClick={(e) => {
              leaving.current = e.currentTarget
              travel(trail.at - 1)
            }}
          >
            <IoChevronBack aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Forward"
            disabled={trail.at === trail.places.length - 1}
            onClick={(e) => {
              leaving.current = e.currentTarget
              travel(trail.at + 1)
            }}
          >
            <IoChevronForward aria-hidden="true" />
          </button>
          <p className="jw-files-crumbs">
            {(place !== 'root' || searching) && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    leaving.current = e.currentTarget
                    visit('root')
                  }}
                >
                  Projects
                </button>
                <span aria-hidden="true">›</span>
              </>
            )}
            <strong>{label}</strong>
          </p>
          <span className="jw-files-views" role="group" aria-label="View">
            {(['list', 'icons'] as const).map((v) => (
              <button
                key={v}
                type="button"
                aria-label={v === 'list' ? 'List' : 'Icons'}
                aria-pressed={view === v}
                onClick={() => setView(v)}
              >
                {v === 'list' ? <IoList aria-hidden="true" /> : <IoGrid aria-hidden="true" />}
              </button>
            ))}
          </span>
          <input
            type="search"
            className="jw-files-search"
            aria-label="Search projects by name or technology"
            placeholder="Search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <nav aria-label="Places" className="jw-files-side">
          {places.map((p, i) => (
            <React.Fragment key={p}>
              {(i === 0 || i === 2) && <p>{i === 0 ? 'Places' : 'Built with'}</p>}
              <button
                type="button"
                aria-current={!searching && place === p ? 'true' : undefined}
                onClick={() => visit(p)}
              >
                {p === 'root' ? (
                  <FolderIcon />
                ) : p === 'featured' ? (
                  <IoStar className="jw-files-star" aria-hidden="true" />
                ) : (
                  <IoPricetagOutline aria-hidden="true" />
                )}
                <span>{titleOf(p)}</span>
                <small>{filesIn(p).length}</small>
              </button>
            </React.Fragment>
          ))}
        </nav>

        <div className="jw-files-main">
          {view === 'list' && rows.length > 0 && (
            <p className="jw-files-heads" aria-hidden="true">
              <span>Name</span>
              <span>Kind</span>
              <span>Built with</span>
            </p>
          )}
          {rows.length === 0 && (
            <p className="jw-files-none">Nothing here is called or built with “{query.trim()}”.</p>
          )}
          <div
            ref={list}
            role={view === 'list' ? 'tree' : 'listbox'}
            aria-label={label}
            className={`jw-files-${view}`}
            onKeyDown={onKeyDown}
          >
            {rows.map((row, i) => {
              const file = row.kind === 'file' ? bySource.get(row.id)! : undefined
              const name = file ? file.name : folderOf(row.id as Category).label
              const open =
                row.kind === 'folder' && view === 'list' ? !closed.has(row.id) : undefined
              const selected = row.id === current?.id
              const stop = selected || (!current && i === 0)
              return (
                <div
                  key={row.id}
                  role={view === 'list' ? 'treeitem' : 'option'}
                  aria-label={file?.featured ? `${name}, selected work` : name}
                  aria-selected={selected}
                  aria-expanded={open}
                  aria-level={view === 'list' ? (row.kind === 'file' ? row.level : 1) : undefined}
                  ref={stop ? atRow : undefined}
                  tabIndex={stop ? 0 : -1}
                  className="jw-files-row"
                  onClick={(e) => onRowClick(row, e)}
                >
                  {view === 'list' && row.kind === 'folder' && (
                    <IoChevronForward className="jw-files-twist" aria-hidden="true" />
                  )}
                  {file ? (
                    <FileIcon project={file} large={view === 'icons'} />
                  ) : (
                    <FolderIcon open={open} />
                  )}
                  <span className="jw-files-label">
                    <span className="jw-files-name">{name}</span>
                    {file?.featured && <IoStar className="jw-files-star" aria-hidden="true" />}
                  </span>
                  {view === 'list' && (
                    <>
                      <span className="jw-files-col">
                        {file ? kindOf(file) : plural(filesIn(row.id as Category).length)}
                      </span>
                      <span className="jw-files-col">{file?.tags.join(', ')}</span>
                    </>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        <div className="jw-files-preview" role="region" aria-label="Preview">
          {project ? (
            <ProjectPreview key={`${project.source} ${plays}`} project={project} />
          ) : (
            <FolderPreview id={current?.kind === 'folder' ? current.id : undefined} />
          )}
        </div>

        <p className="jw-files-status">
          <span>{plural(count)}</span>
          <span>{pathOf(current?.kind === 'folder' ? current.id : place, project)}</span>
        </p>
      </div>
    </section>
  )
}

export default Portfolio
