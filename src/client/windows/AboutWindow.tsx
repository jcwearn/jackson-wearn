import React from 'react'
import { useDesktop } from '../desktop/desktopContext'

const AboutWindow: React.FC = () => {
  const d = useDesktop()

  return (
    <div className="mx-auto max-w-2xl p-5 text-left">
      <div className="flex items-center gap-4">
        <div className="relative h-20 w-20 shrink-0">
          <img
            src="/profile.jpg"
            alt="Jackson"
            className="h-full w-full rounded-full object-cover dark:grayscale"
          />
          <img
            src="/sunglasses.png"
            alt="Sunglasses"
            className={`absolute top-4 left-6 h-1/3 w-1/3 transition-opacity duration-300 ${
              d.dark ? 'opacity-0' : 'opacity-100'
            }`}
          />
        </div>
        <div>
          <h3 className="jw-serif text-2xl font-bold">Jackson Wearn</h3>
          <p className="jw-muted text-sm">
            Senior Software Engineer · Backend &amp; Infrastructure
          </p>
        </div>
      </div>

      <p className="mt-4">
        I build and run backends that have to stay up: high-scale APIs and distributed systems,
        mostly Go on Kubernetes, with enough frontend to ship the whole thing.
      </p>
      <p className="mt-3">
        Off the clock: mountain biking, hiking, camping, rollerblading, board games and vegetarian
        cooking.
      </p>

      <p className="mt-5 flex flex-wrap gap-3">
        <button type="button" className="jw-button" onClick={() => d.open('projects')}>
          See all projects
        </button>
        <button
          type="button"
          className="jw-button jw-button-quiet"
          onClick={() => d.open('contact')}
        >
          Say hi
        </button>
      </p>
    </div>
  )
}

export default AboutWindow
