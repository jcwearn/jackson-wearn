import React, { useEffect, useRef, useState } from 'react'
import { useDesktop } from '../desktop/desktopContext'
import { execute, welcome } from '../desktop/terminal'

type Line = { text: string; input?: boolean }

const TerminalWindow: React.FC = () => {
  const d = useDesktop()
  const [lines, setLines] = useState<Line[]>(() => welcome.map((text) => ({ text })))
  const [value, setValue] = useState('')
  const history = useRef<string[]>([])
  const cursor = useRef(0)
  const input = useRef<HTMLInputElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useEffect(() => {
    input.current?.focus({ preventScroll: true })
  }, [])

  // Every render, not just a new line: the output is what grows this box.
  useEffect(() => {
    scroller.current?.scrollTo?.({ top: scroller.current.scrollHeight })
  })

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const line = value
    setValue('')
    if (line.trim()) {
      history.current.push(line)
      cursor.current = history.current.length
    }

    const { lines: out, effect } = execute(line, d.dark)
    setLines((prev) => [
      ...(effect?.kind === 'clear' ? [] : prev),
      ...(effect?.kind === 'clear' ? [] : [{ text: line, input: true }]),
      ...out.map((text) => ({ text })),
    ])

    if (effect?.kind === 'open') d.open(effect.app)
    else if (effect?.kind === 'site') d.openSite(effect.url)
    else if (effect?.kind === 'theme') d.setDark(effect.dark)
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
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
      <div role="log" aria-label="Terminal output">
        {lines.map((line, i) => (
          <p key={i} className={line.input ? 'jw-term-input' : undefined}>
            {line.input ? `$ ${line.text}` : line.text}
          </p>
        ))}
      </div>
      <form onSubmit={submit} className="jw-term-prompt">
        <label htmlFor="terminal-input" aria-hidden="true">
          $
        </label>
        <input
          ref={input}
          id="terminal-input"
          aria-label="Command"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={onKeyDown}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
        />
      </form>
    </div>
  )
}

export default TerminalWindow
