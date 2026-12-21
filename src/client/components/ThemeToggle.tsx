import React from 'react'
import { FaMoon, FaSun } from 'react-icons/fa'

const ThemeToggle: React.FC<{ darkMode: boolean; onToggle: () => void }> = ({
  darkMode,
  onToggle,
}) => {
  const label = darkMode ? 'Switch to light theme' : 'Switch to dark theme'
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={label}
      aria-pressed={darkMode}
      data-tip={label}
      className="jw-bar-toggle"
    >
      {darkMode ? <FaSun size={16} aria-hidden="true" /> : <FaMoon size={16} aria-hidden="true" />}
    </button>
  )
}

export default ThemeToggle
