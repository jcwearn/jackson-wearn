import React from 'react'
import { IoBookOutline, IoOpenOutline } from 'react-icons/io5'
import { canFrame, siteShortcuts } from '../../desktop/apps'
import { useDesktop } from '../../desktop/desktopContext'

const hostOf = (url: string) => new URL(url).host

/** The page fills the screen, with the address and tools along the bottom as in Safari. */
const BrowserScreen: React.FC = () => {
  const d = useDesktop()
  const url = d.browserUrl

  return (
    <div className="ios-browser">
      {url && canFrame(url) ? (
        <iframe
          key={url}
          title={hostOf(url)}
          src={url}
          className="jw-frame"
          referrerPolicy="no-referrer"
          // As in BrowserWindow: every URL here is another origin.
          // oxlint-disable-next-line react/iframe-missing-sandbox
          sandbox="allow-scripts allow-same-origin allow-forms allow-pointer-lock allow-popups allow-popups-to-escape-sandbox"
        />
      ) : url ? (
        <div className="ios-screen ios-blocked" role="status">
          <p>{hostOf(url)} will not load in a frame.</p>
          <a className="ios-pill" href={url} target="_blank" rel="noopener noreferrer">
            Open in a new tab
          </a>
        </div>
      ) : (
        <div className="ios-screen">
          <p className="ios-large-title">Favorites</p>
          <ul className="ios-favorites" aria-label="Bookmarks">
            {siteShortcuts.map((site) => (
              <li key={site.id}>
                <button type="button" onClick={() => d.setBrowserUrl(site.url)}>
                  <span aria-hidden="true">{site.label[0]}</span>
                  {site.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="ios-toolbar">
        <button type="button" aria-label="Favorites" onClick={() => d.setBrowserUrl(null)}>
          <IoBookOutline aria-hidden="true" />
        </button>
        <div className="ios-address" aria-label="Address">
          {url ? hostOf(url) : 'Favorites'}
        </div>
        {url ? (
          <a href={url} target="_blank" rel="noopener noreferrer" aria-label="Open in a new tab">
            <IoOpenOutline aria-hidden="true" />
          </a>
        ) : (
          <span />
        )}
      </div>
    </div>
  )
}

export default BrowserScreen
