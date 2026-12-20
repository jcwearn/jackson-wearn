import React from 'react'
import { canFrame, siteShortcuts } from '../desktop/apps'
import { useDesktop } from '../desktop/desktopContext'

const hostOf = (url: string) => new URL(url).host

/**
 * A small browser: bookmarks, a New tab button and a frame. A site that refuses
 * framing (World Clock) still opens here, with a note saying why the page is
 * not shown and a link to a real tab.
 */
const BrowserWindow: React.FC = () => {
  const d = useDesktop()
  const url = d.browserUrl
  const blocked = url !== null && !canFrame(url)

  return (
    <div className="jw-browser">
      <div className="jw-browser-bar">
        <button
          type="button"
          className="jw-button jw-button-quiet"
          onClick={() => d.setBrowserUrl(null)}
        >
          New tab
        </button>
        <div className="jw-address" aria-label="Address">
          {url ? hostOf(url) : 'New tab'}
        </div>
        {url && !blocked && (
          <a href={url} target="_blank" rel="noopener noreferrer" className="jw-link text-sm">
            Open in a new tab
          </a>
        )}
      </div>
      <ul className="jw-bookmarks" aria-label="Bookmarks">
        {siteShortcuts.map((site) => (
          <li key={site.id}>
            <button
              type="button"
              className="jw-bookmark"
              aria-current={url === site.url ? 'true' : undefined}
              onClick={() => d.setBrowserUrl(site.url)}
            >
              {site.label}
            </button>
          </li>
        ))}
      </ul>
      {blocked ? (
        <div className="jw-newtab" role="status">
          <h3 className="jw-serif text-xl font-bold">{hostOf(url)} will not load in a frame</h3>
          <p className="jw-muted mx-auto mt-2 max-w-sm text-sm">
            The site tells browsers not to show it inside another page, so it cannot open in this
            window.
          </p>
          <p className="mt-4">
            <a href={url} target="_blank" rel="noopener noreferrer" className="jw-button">
              Open in a new tab
            </a>
          </p>
        </div>
      ) : url ? (
        <iframe
          key={url}
          title={hostOf(url)}
          src={url}
          className="jw-frame"
          referrerPolicy="no-referrer"
          // Both flags are needed for these sites to keep their own cookies and
          // storage. The usual escape (a framed page unsandboxing itself) needs the
          // frame to share our origin, and every URL here is another origin.
          // oxlint-disable-next-line react/iframe-missing-sandbox
          sandbox="allow-scripts allow-same-origin allow-forms allow-pointer-lock allow-popups allow-popups-to-escape-sandbox"
        />
      ) : (
        <div className="jw-newtab">
          <h3 className="jw-serif text-xl font-bold">New tab</h3>
          <p className="jw-muted mt-1 text-sm">Pick a bookmark.</p>
        </div>
      )}
    </div>
  )
}

export default BrowserWindow
