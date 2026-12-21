import React from 'react'
import { FaMoon, FaSun } from 'react-icons/fa'

const ThemeToggle: React.FC<{ darkMode: boolean; onToggle: () => void }> = ({
  darkMode,
  onToggle,
}) => (
  <button
    type="button"
    onClick={onToggle}
    aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
    aria-pressed={darkMode}
    className="jw-theme-toggle"
  >
    {darkMode ? <FaSun size={16} aria-hidden="true" /> : <FaMoon size={16} aria-hidden="true" />}
  </button>
)

export default ThemeToggle
