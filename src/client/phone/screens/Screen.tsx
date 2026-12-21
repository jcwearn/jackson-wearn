import React from 'react'

/** How far a screen scrolls before its large title has left and the bar takes it over. */
const TITLE_HEIGHT = 36

/** One scrolling page of a phone app, under the navigation bar. */
const Screen: React.FC<{
  title?: string
  className?: string
  ref?: React.Ref<HTMLDivElement>
  children: React.ReactNode
}> = ({ title, className = '', ref, children }) => (
  <div
    ref={ref}
    className={`ios-screen ${className}`}
    data-large={title ? '' : undefined}
    onScroll={(e) => {
      e.currentTarget
        .closest('.jw-phone-app')
        ?.toggleAttribute('data-scrolled', e.currentTarget.scrollTop > TITLE_HEIGHT)
    }}
  >
    {/* The bar's heading names the page; this is its larger copy. */}
    {title && (
      <p className="ios-large-title" aria-hidden="true">
        {title}
      </p>
    )}
    {children}
  </div>
)

export default Screen
