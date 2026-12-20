import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useDarkMode } from './useDarkMode'

const isDark = () => document.documentElement.classList.contains('dark')

// index.html's inline script decides the theme before first paint and leaves
// the answer as a class on <html>; the hook starts from that class.
const scriptSetDark = () => document.documentElement.classList.add('dark')

describe('useDarkMode', () => {
  it('starts dark when the inline script added the class', () => {
    scriptSetDark()

    const { result } = renderHook(() => useDarkMode())

    expect(result.current.dark).toBe(true)
    expect(isDark()).toBe(true)
  })

  it('starts light when the inline script left the class off', () => {
    const { result } = renderHook(() => useDarkMode())

    expect(result.current.dark).toBe(false)
    expect(isDark()).toBe(false)
  })

  it('toggles the class and the stored value together', () => {
    scriptSetDark()
    const { result } = renderHook(() => useDarkMode())
    expect(localStorage.getItem('theme')).toBe('dark')

    act(() => result.current.toggle())

    expect(result.current.dark).toBe(false)
    expect(isDark()).toBe(false)
    expect(localStorage.getItem('theme')).toBe('light')

    act(() => result.current.toggle())

    expect(result.current.dark).toBe(true)
    expect(isDark()).toBe(true)
    expect(localStorage.getItem('theme')).toBe('dark')
  })

  it('writes the theme on mount, so a fresh visitor gets a stored preference', () => {
    scriptSetDark()
    expect(localStorage.getItem('theme')).toBeNull()

    renderHook(() => useDarkMode())

    expect(localStorage.getItem('theme')).toBe('dark')
  })
})
