// Builds public/og.png, the 1200x630 card iMessage, Slack and LinkedIn show
// when someone pastes a link to the site.
//
// One card for the whole site, not one per route. The three pages share a
// header and a subject, and scrapers do not run JavaScript, so per-route cards
// would mean a prerender step to give each URL its own <head> -- a lot of
// machinery for three pages. So the card is the site's own desktop: the same
// topographic wallpaper and JW monogram, and the About window with the same
// portrait (grayscale, as dark mode renders it), name and role line. A preview
// looks like the page it opens.
//
// Rasterizing is done by the Chrome already installed on this machine, which is
// why this is deliberately not part of `npm run build`: the deploy builds on a
// Linux runner without this Mac's Chrome, and CI builds with no network at
// all. public/og.png is committed, like public/resume.pdf, and index.html
// points at it by absolute URL.
//
// Rerun it after changing the portrait, the name or the role line in
// src/client/windows/AboutWindow.tsx, or the desktop's colours, and commit the
// result:
//
//   npm run og:build
//
// Unlike scripts/fetch-resume.ts, this fails loudly rather than skipping. That
// one runs unattended in prebuild, where the committed copy is the real source
// of truth and a failed refresh should not stop a deploy. This one is run by a
// person who wants a new card, so a silent skip would just leave the old one in
// place while looking like it worked.

import { spawn } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { TOPO_SIZE, contours } from '../src/client/desktop/topo.ts'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

const WIDTH = 1200
const HEIGHT = 630

// Apple's link fetcher gives up on large images, and a preview that never
// arrives is worse than a plain one.
const BUDGET_BYTES = 500_000

// Straight from src/client/windows/AboutWindow.tsx, so the card cannot quietly
// disagree with the page it links to. Nothing enforces that -- see the note in
// CLAUDE.md.
const NAME = 'Jackson Wearn'
const ROLE = ['Senior Software Engineer', 'Backend &amp; Infrastructure']
const SITE = 'jacksonwearn.com'

// The dark desktop palette: the --jw-* custom properties under `.dark` in
// src/client/desktop/desktop.css, copied here because the card is a standalone
// page that cannot import a stylesheet that depends on Tailwind.
const BG = '#0b0d17' // --jw-bg
const INK = '#e9eaf5' // --jw-ink
const MUTED = '#a0a6c8' // --jw-muted
const WIN = '#14172b' // --jw-win
const BAR = '#1d2142' // --jw-bar
const LINE = '#343a6c' // --jw-line
const CONTOUR = '#252a57' // --jw-contour
const ACCENT = '#f6b04c' // --jw-accent

/**
 * The portrait is inlined rather than linked because the page is rendered from
 * a temp directory, where a relative path to public/profile.jpg would 404 and
 * Chrome would cheerfully screenshot the broken-image icon. Inlining also means
 * the render needs no network at all -- the site is system fonts only.
 */
function dataUri(path: string): string {
  const bytes = readFileSync(join(ROOT, path))
  // A wrong-but-present file is the failure that survives to production, so
  // check the magic number rather than trusting the extension.
  if (bytes.subarray(0, 3).toString('hex') !== 'ffd8ff') {
    throw new Error(`${path} is not a JPEG`)
  }
  return `data:image/jpeg;base64,${bytes.toString('base64')}`
}

// --- the card ---------------------------------------------------------------

const paths = contours.map((d) => `<path d="${d}" />`).join('')

const card = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      body {
        position: relative;
        width: ${WIDTH}px;
        height: ${HEIGHT}px;
        overflow: hidden;
        background: ${BG};
        color: ${INK};
        /* The same stack as :root in src/client/index.css, rendered by the same Mac,
           so the card is set in the face the site is actually set in. */
        font-family: system-ui, Avenir, Helvetica, Arial, sans-serif;
        -webkit-font-smoothing: antialiased;
      }
      .topo {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        fill: none;
        stroke: ${CONTOUR};
        stroke-width: 1.6;
      }
      .monogram {
        position: absolute;
        right: 70px;
        bottom: -70px;
        font-family: 'Iowan Old Style', Palatino, Georgia, serif;
        font-weight: 700;
        font-size: 420px;
        line-height: 1;
        letter-spacing: -0.04em;
        color: ${CONTOUR};
      }
      .menubar {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        display: flex;
        align-items: center;
        gap: 26px;
        height: 44px;
        padding: 0 24px;
        background: ${WIN};
        border-bottom: 2px solid ${LINE};
        font-size: 19px;
      }
      .brand { font-family: ui-monospace, Menlo, monospace; font-weight: 700; }
      .menubar .on { font-weight: 700; box-shadow: inset 0 -3px 0 ${ACCENT}; padding-bottom: 2px; }
      .window {
        position: absolute;
        left: 80px;
        top: 130px;
        width: 880px;
        background: ${WIN};
        border: 3px solid ${LINE};
        border-radius: 18px;
        overflow: hidden;
        box-shadow: 0 24px 64px rgba(0, 0, 0, 0.55);
      }
      .titlebar {
        position: relative;
        display: flex;
        align-items: center;
        height: 54px;
        padding: 0 20px;
        background: ${BAR};
        border-bottom: 3px solid ${LINE};
        font-size: 19px;
        font-weight: 600;
      }
      .lights { display: flex; gap: 11px; }
      .lights i { width: 18px; height: 18px; border-radius: 50%; border: 2px solid ${LINE}; }
      .title { position: absolute; left: 0; right: 0; text-align: center; }
      .body {
        display: flex;
        align-items: center;
        gap: 44px;
        padding: 44px 52px 48px;
      }
      .portrait {
        flex: none;
        width: 230px;
        height: 230px;
        border-radius: 50%;
        object-fit: cover;
        /* Dark mode renders this photo grayscale and fades the sunglasses out.
           The card is a dark-mode card, so it does both. */
        filter: grayscale(1);
      }
      h1 {
        font-family: 'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, serif;
        font-size: 64px;
        font-weight: 700;
        line-height: 1;
        letter-spacing: -0.01em;
        /* A two-word name broken over two lines looks like a mistake. If a
           longer one ever overflows, that is visible in the render, which is
           the point of looking at it. */
        white-space: nowrap;
      }
      .rule { width: 96px; height: 6px; margin: 24px 0; border-radius: 3px; background: ${ACCENT}; }
      p { font-size: 31px; font-weight: 500; line-height: 1.32; color: ${MUTED}; }
      .site {
        position: absolute;
        right: 64px;
        bottom: 48px;
        padding: 10px 24px;
        background: ${ACCENT};
        color: #1a1405;
        border: 3px solid ${LINE};
        border-radius: 14px;
        font-size: 28px;
        font-weight: 700;
        letter-spacing: 0.02em;
      }
    </style>
  </head>
  <body>
    <svg class="topo" viewBox="0 0 ${TOPO_SIZE.w} ${TOPO_SIZE.h}" preserveAspectRatio="xMidYMid slice">${paths}</svg>
    <div class="monogram">JW</div>
    <div class="menubar"><span class="brand">jwOS</span><span class="on">About</span><span>Projects</span><span>Resume</span><span>Contact</span><span>Terminal</span></div>
    <div class="window">
      <div class="titlebar">
        <div class="lights"><i style="background:#ff5f57"></i><i style="background:#febc2e"></i><i style="background:#28c840"></i></div>
        <div class="title">About</div>
      </div>
      <div class="body">
        <img class="portrait" src="${dataUri('public/profile.jpg')}" alt="" />
        <div>
          <h1>${NAME}</h1>
          <div class="rule"></div>
          <!-- Two lines, and the middot dropped: the single string needs more
               than the column has at a size legible in a thumbnail. -->
          <p>${ROLE[0]}<br />${ROLE[1]}</p>
        </div>
      </div>
    </div>
    <div class="site">${SITE}</div>
  </body>
</html>`

// --- rasterize --------------------------------------------------------------

const scratch = mkdtempSync(join(tmpdir(), 'jackson-wearn-og-'))

/**
 * Chrome writes the screenshot and then declines to exit, so waiting on the
 * process would wait forever. Wait on the file instead: once it has appeared
 * and stopped growing, the picture is taken and Chrome has nothing left to say.
 */
async function written(path: string, timeoutMs = 30_000): Promise<void> {
  const deadline = Date.now() + timeoutMs
  let previous = -1

  while (Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 250))
    const size = statSync(path, { throwIfNoEntry: false })?.size ?? -1
    if (size > 0 && size === previous) return
    previous = size
  }
  throw new Error(`Chrome never produced ${path}`)
}

async function shoot(html: string, output: string): Promise<void> {
  const page = join(scratch, 'card.html')
  const target = join(ROOT, 'public', output)
  writeFileSync(page, html)
  // Otherwise a stale file from an earlier run satisfies the wait immediately
  // and the checks below pass on the wrong picture.
  rmSync(target, { force: true })

  const chrome = spawn(
    CHROME,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--no-first-run',
      '--no-default-browser-check',
      '--force-device-scale-factor=1',
      `--user-data-dir=${join(scratch, 'profile')}`,
      `--window-size=${WIDTH},${HEIGHT}`,
      `--screenshot=${target}`,
      `file://${page}`,
    ],
    { stdio: 'ignore', detached: true },
  )

  try {
    await written(target)
  } finally {
    // Detached, so the whole process group goes -- Chrome leaves helpers behind.
    try {
      process.kill(-chrome.pid!, 'SIGKILL')
    } catch {
      chrome.kill('SIGKILL')
    }
  }

  // Read the dimensions back out of the PNG header rather than trusting the
  // flag: a device-scale surprise produces a 2400x1260 file that looks fine
  // locally and blows the byte budget in front of a scraper.
  const png = readFileSync(target)
  const [width, height] = [png.readUInt32BE(16), png.readUInt32BE(20)]
  if (width !== WIDTH || height !== HEIGHT) {
    throw new Error(`${output} came out ${width}x${height}, wanted ${WIDTH}x${HEIGHT}`)
  }

  const bytes = png.byteLength
  if (bytes > BUDGET_BYTES) {
    throw new Error(
      `${output} is ${Math.round(bytes / 1024)}KB, over the ${BUDGET_BYTES / 1024}KB budget`,
    )
  }

  console.log(`[build-og] public/${output}: ${width}x${height}, ${Math.round(bytes / 1024)}KB`)
}

try {
  await shoot(card, 'og.png')
} finally {
  rmSync(scratch, { recursive: true, force: true })
}
