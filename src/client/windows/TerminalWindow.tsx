import React, { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useDesktop } from '../desktop/desktopContext'
import {
  type Completion,
  type Line,
  complete,
  execute,
  plain,
  prompt,
  welcome,
} from '../desktop/terminal'
import { HOME } from '../desktop/terminalFs'

/** A line of output, or a command the visitor typed (shown with the prompt it was typed at). */
type Shown = { line: Line; typed?: string; at?: string }

/** Matches listed under the prompt. `index` is -1 until Tab picks one. */
type Menu = {
  head: string
  tail: string
  /** The line as it was when the list opened, for Escape. */
  line: string
  caret: number
  matches: Completion[]
  index: number
}

/**
 * A prompt cut after each slash: a narrow Terminal breaks it only there, the
 * same way at the live prompt and in the command echoed above it.
 */
const promptPieces = (at: string) => at.match(/[^/]*\/|[^/]+$/g) ?? [at]

const segments = (line: Line) =>
  line.map((seg, j) => (
    <span
      key={j}
      className={
        [seg.kind && `jw-t-${seg.kind}`, seg.whole && 'jw-t-whole'].filter(Boolean).join(' ') ||
        undefined
      }
    >
      {seg.text}
    </span>
  ))

const TerminalWindow: React.FC = () => {
  const d = useDesktop()
  const [lines, setLines] = useState<Shown[]>(() => welcome.map((line) => ({ line })))
  const [cwd, setCwd] = useState<string[]>(HOME)
  const [prev, setPrev] = useState<string[]>(HOME)
  const [value, setValue] = useState('')
  const [menu, setMenu] = useState<Menu | null>(null)
  const [status, setStatus] = useState('')
  const caretAt = useRef<number | null>(null)
  const history = useRef<string[]>([])
  const cursor = useRef(0)
  const input = useRef<HTMLInputElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useEffect(() => {
    input.current?.focus({ preventScroll: true })
  }, [])

  // The caret can only be placed once React has put the new text in the input.
  useLayoutEffect(() => {
    if (caretAt.current === null) return
    input.current?.setSelectionRange(caretAt.current, caretAt.current)
    caretAt.current = null
  })

  const close = () => {
    setMenu(null)
    setStatus('')
  }

  const put = (text: string, caret: number) => {
    setValue(text)
    caretAt.current = caret
  }

  // Every render, not just a new line: the output is what grows this box.
  useEffect(() => {
    scroller.current?.scrollTo?.({ top: scroller.current.scrollHeight })
  })

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const line = value
    setValue('')
    close()
    if (line.trim()) {
      history.current.push(line)
      cursor.current = history.current.length
    }

    const result = execute(line, { dark: d.dark, cwd, prev })
    const { effect } = result
    if (result.cwd) {
      setCwd(result.cwd)
      setPrev(result.prev ?? cwd)
    }
    setLines((previous) => [
      ...(effect?.kind === 'clear' ? [] : previous),
      ...(effect?.kind === 'clear' ? [] : [{ line: [], typed: line, at: prompt(cwd) }]),
      ...result.lines.map((l) => ({ line: l })),
    ])

    if (effect?.kind === 'open') d.open(effect.app)
    else if (effect?.kind === 'site') d.openSite(effect.url)
    else if (effect?.kind === 'theme') d.setDark(effect.dark)
  }

  const pick = (open: Menu, index: number) => {
    const match = open.matches[index]
    setMenu({ ...open, index })
    put(open.head + match.insert + open.tail, open.head.length + match.insert.length)
    setStatus(`${match.label}, ${index + 1} of ${open.matches.length}`)
  }

  const onTab = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (menu) {
      e.preventDefault()
      const n = menu.matches.length
      const step = e.shiftKey ? n - 1 : 1
      pick(menu, menu.index < 0 && e.shiftKey ? n - 1 : (menu.index + step) % n)
      return
    }
    if (e.shiftKey) return

    const caret = e.currentTarget.selectionStart ?? value.length
    const before = value.slice(0, caret)
    if (!before.trim()) return
    e.preventDefault()

    const { start, matches, fill } = complete(before, { dark: d.dark, cwd, prev })
    if (!matches.length) return
    const head = value.slice(0, start)
    const tail = value.slice(caret)
    if (fill.length > before.length - start) {
      put(head + fill + tail, head.length + fill.length)
      return
    }
    if (matches.length === 1) return
    setMenu({ head, tail, line: value, caret, matches, index: -1 })
    setStatus(`${matches.length} matches: ${matches.map((m) => m.label).join(', ')}`)
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Tab') return onTab(e)
    if (menu && e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      put(menu.line, menu.caret)
      close()
      return
    }
    if (['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return
    if (menu) close()

    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
    e.preventDefault()
    const last = history.current.length
    cursor.current = Math.min(Math.max(cursor.current + (e.key === 'ArrowUp' ? -1 : 1), 0), last)
    setValue(history.current[cursor.current] ?? '')
  }

  return (
    <div
      ref={scroller}
      className="jw-terminal"
      onClick={() => {
        if (!getSelection()?.toString()) input.current?.focus()
      }}
    >
      <div role="log" aria-label="Terminal output" className="jw-term-log">
        {lines.map((entry, i) =>
          entry.typed !== undefined ? (
            <p key={i} className="jw-term-input">
              {promptPieces(entry.at!).map((piece, j) => (
                <Fragment key={j}>
                  {j > 0 && <wbr />}
                  {piece}
                </Fragment>
              ))}
              {` ${entry.typed}`}
            </p>
          ) : entry.line[0]?.col ? (
            <p
              key={i}
              className="jw-term-cols"
              data-col={entry.line[0].col}
              style={{ '--jw-col': `${entry.line[0].col}ch` } as React.CSSProperties}
            >
              <span className="jw-term-key">{plain([entry.line[0]])}</span>
              <span className="jw-term-val">{segments(entry.line.slice(1))}</span>
            </p>
          ) : (
            // An empty paragraph has no height, so a blank line, whether it has no
            // segments or only empty ones (a file's '' lines), holds a space.
            <p key={i}>{entry.line.every((seg) => !seg.text) ? '\u00a0' : segments(entry.line)}</p>
          ),
        )}
      </div>
      <form onSubmit={submit} className="jw-term-prompt">
        <label htmlFor="terminal-input" aria-hidden="true">
          {promptPieces(prompt(cwd)).map((piece, i) => (
            <span key={i}>{piece}</span>
          ))}
        </label>
        <input
          ref={input}
          id="terminal-input"
          aria-label="Command"
          value={value}
          onChange={(e) => {
            setValue(e.target.value)
            close()
          }}
          onKeyDown={onKeyDown}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
        />
      </form>
      {menu && (
        <ul className="jw-term-matches" aria-label="Matches">
          {menu.matches.map((m, i) => (
            <li
              key={m.insert}
              className={m.kind ? `jw-t-${m.kind}` : undefined}
              aria-current={i === menu.index ? 'true' : undefined}
            >
              {m.label}
            </li>
          ))}
        </ul>
      )}
      <p className="sr-only" role="status">
        {status}
      </p>
    </div>
  )
}

export default TerminalWindow
