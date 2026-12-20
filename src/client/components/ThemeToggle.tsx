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
    className="absolute top-4 right-4 p-2 rounded-full bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
  >
    {darkMode ? <FaSun size={20} aria-hidden="true" /> : <FaMoon size={20} aria-hidden="true" />}
  </button>
)

export default ThemeToggle
