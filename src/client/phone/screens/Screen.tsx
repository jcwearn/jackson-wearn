import React from 'react'

/** One scrolling page of a phone app, under its title bar. */
const Screen: React.FC<{
  className?: string
  ref?: React.Ref<HTMLDivElement>
  children: React.ReactNode
}> = ({ className = '', ref, children }) => (
  <div ref={ref} className={`jwm-screen ${className}`}>
    {children}
  </div>
)

export default Screen
