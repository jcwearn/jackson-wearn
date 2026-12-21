import React from 'react'
import Parallax from './Parallax'

const Portrait: React.FC<{ darkMode: boolean; size: string }> = ({ darkMode, size }) => (
  <div className={`relative mx-auto ${size}`}>
    <img src="/profile.jpg" alt="Jackson" className="w-full h-full rounded-full dark:grayscale" />
    <img
      src="/sunglasses.png"
      alt="Sunglasses"
      className={`absolute top-[21%] left-[33%] w-1/3 h-1/3 transition-opacity duration-300 ${
        !darkMode ? 'opacity-100' : 'opacity-0'
      }`}
    />
  </div>
)

const Header: React.FC<{ darkMode: boolean; home: boolean }> = ({ darkMode, home }) => {
  if (!home) {
    return (
      <header className="w-full text-center p-6 bg-gray-100 dark:bg-gray-900">
        <Portrait darkMode={darkMode} size="w-16 h-16" />
        <h1 className="font-display text-2xl font-bold mt-3">Jackson Wearn</h1>
        <p className="text-gray-700 dark:text-gray-300">
          Senior Software Engineer · Backend &amp; Infrastructure
        </p>
      </header>
    )
  }

  return (
    <header className="relative w-full overflow-hidden bg-gray-100 px-6 py-16 text-center dark:bg-gray-900 md:py-24">
      {/* The dot grid moves at 0.3x the page; the portrait at 1x. The gap
          between the two is the depth. */}
      <Parallax speed={0.3} className="pointer-events-none absolute inset-x-0 -top-40 -bottom-40">
        <div
          aria-hidden="true"
          className="h-full w-full text-gray-400/50 dark:text-gray-600/50 [background-image:radial-gradient(currentColor_1.5px,transparent_1.5px)] [background-size:24px_24px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]"
        />
      </Parallax>
      <div className="relative">
        <Portrait darkMode={darkMode} size="w-40 h-40 md:w-48 md:h-48" />
        <h1 className="font-display text-5xl font-bold tracking-tight mt-8 md:text-7xl">
          Jackson Wearn
        </h1>
        <p className="mt-3 text-lg text-gray-700 dark:text-gray-300 md:text-xl">
          Senior Software Engineer · Backend &amp; Infrastructure
        </p>
      </div>
    </header>
  )
}

export default Header
