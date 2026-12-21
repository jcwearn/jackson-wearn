import React from 'react'
import { Outlet, useLocation } from 'react-router'
import { useDarkMode } from '../hooks/useDarkMode'
import Footer from './Footer'
import Header from './Header'
import Nav from './Nav'
import ScrollToTop from './ScrollToTop'
import ThemeToggle from './ThemeToggle'

/**
 * The page chrome shared by every route: sticky nav bar with the theme toggle,
 * header, footer, and the content column. The home page runs full width so its
 * sections can carry their own backgrounds; other pages stay in a narrow column.
 *
 * This is the single caller of useDarkMode -- see the note on the hook for
 * why that matters.
 */
const Layout: React.FC = () => {
  const { dark, toggle } = useDarkMode()
  const { pathname } = useLocation()
  const home = pathname === '/'

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-gray-800 text-black dark:text-white">
      <ScrollToTop key={pathname} />
      <div className="sticky top-0 z-20 flex items-center justify-between border-b border-gray-300/60 bg-white/80 px-6 py-3 backdrop-blur dark:border-gray-700/60 dark:bg-gray-900/80">
        <Nav />
        <ThemeToggle darkMode={dark} onToggle={toggle} />
      </div>
      <Header darkMode={dark} home={home} />
      <div
        className={`flex-1 flex flex-col items-center w-full ${
          home ? '' : 'justify-center max-w-3xl px-6 mx-auto'
        }`}
      >
        <Outlet />
      </div>
      <Footer />
    </div>
  )
}

export default Layout
