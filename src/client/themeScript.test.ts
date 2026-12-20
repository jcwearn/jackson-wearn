import { describe, expect, it } from 'vitest'
import html from '../../index.html?raw'

// The inline script in index.html is what stops light-mode visitors seeing the
// dark default flash before React mounts. Run the real script from the real
// file against jsdom's localStorage.
const script = /<script>([\s\S]*?)<\/script>/.exec(html)?.[1]

const run = () => new Function(script!)()
const isDark = () => document.documentElement.classList.contains('dark')

describe('index.html theme script', () => {
  it('exists as the one inline script', () => {
    expect(script).toBeTruthy()
  })

  it('leaves light visitors without the dark class', () => {
    localStorage.setItem('theme', 'light')
    run()
    expect(isDark()).toBe(false)
  })

  it('makes a stored dark theme dark', () => {
    localStorage.setItem('theme', 'dark')
    run()
    expect(isDark()).toBe(true)
  })

  it('defaults a first-time visitor to dark', () => {
    run()
    expect(isDark()).toBe(true)
  })

  it('treats an unrecognised stored value as dark', () => {
    localStorage.setItem('theme', 'solarized')
    run()
    expect(isDark()).toBe(true)
  })

  it('stays dark when storage is unreadable', () => {
    const spy = Object.getOwnPropertyDescriptor(window, 'localStorage')!
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('blocked')
      },
    })
    try {
      run()
    } finally {
      Object.defineProperty(window, 'localStorage', spy)
    }
    expect(isDark()).toBe(true)
  })
})
