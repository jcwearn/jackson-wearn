import React from 'react'
import { IoBookOutline, IoOpenOutline } from 'react-icons/io5'
import { canFrame, siteShortcuts } from '../../desktop/apps'
import { useDesktop } from '../../desktop/desktopContext'

const hostOf = (url: string) => new URL(url).host

/** The page fills the screen, with the address and tools along the bottom as in a mobile browser. */
const BrowserScreen: React.FC = () => {
  const d = useDesktop()
  const url = d.browserUrl

  return (
    <div className="jwm-browser">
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
        <div className="jwm-screen jwm-blocked" role="status">
          <p>{hostOf(url)} will not load in a frame.</p>
          <a className="jwm-pill" href={url} target="_blank" rel="noopener noreferrer">
            Open in a new tab
          </a>
        </div>
      ) : (
        <div className="jwm-screen">
          <p className="jwm-favorites-title">Favorites</p>
          <ul className="jwm-favorites" aria-label="Bookmarks">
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
      <div className="jwm-toolbar">
        <button type="button" aria-label="Favorites" onClick={() => d.setBrowserUrl(null)}>
          <IoBookOutline aria-hidden="true" />
        </button>
        <div className="jwm-address" aria-label="Address">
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
