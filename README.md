# jacksonwearn.com

Personal site. React + TypeScript on Vite, styled with Tailwind, served by one Cloudflare Worker
that also handles the contact form.

The site is a desktop: a menu bar, desktop icons, a dock and windows. A click on the bare desktop (or
the dock's Show desktop button) slides them all aside until the next click.

The windows stay tidy on their own. Each keeps its own size side by side, beside the desktop icons;
when the row gets too wide it slides over the icons, which the dock and the menu bar repeat, and only
then do the windows share the space in columns and rows, none smaller than 420 by 260. Tab skips
icons they fully cover. When no more fit, the window used longest ago goes to the dock and the new
one takes its place; windows sent away by a smaller browser return when it grows. Dragging a window
onto another swaps them, and closing or minimizing one gives the others room. From the keyboard,
arrows on a title bar swap neighbors.

In a browser wider than 1728px the windows also grow, smoothly from their own size there to the
most their content can use at 2060px (About 560 by 640, Selected work and Resume 800 by 1100), and
stand in the middle of the screen. The home page opens About alone, and a window alone, whether
from the home page or a link, stands in the middle in any browser wider than 900 px, until another window opens. Where they share the space, the block is no
larger than its content can use, so a fourth window goes under a short one and the wallpaper shows
around them. With Tidy off they start in the same places, a new window opens where it covers the
least of the others, and windows nobody has moved follow the browser's size. Resizing the browser
never opens or closes a window. The sizes are in `desktop/apps.ts`.

Every window has a corner to resize it from, and each gap, free bottom edge and free right edge can be
dragged too; its bar shows under the pointer. A corner or free edge changes one window: those to its
right move along, and give up width only once the free space is used. A gap trades between the two
windows beside it, and that trade lasts until a window opens or closes. A size given by a corner or
edge lasts until the window is closed or the page reloads, giving way while there is no room for it.
Where the windows share the space, a side with another window beyond it moves the gap between them,
as a trade, and only a free side gives its window a size of its own.
Shift with arrows on a title bar does what the corner does. The rules are in `desktop/tiling.ts`.

The Tidy switch in the menu bar, on by default and remembered by the browser, turns that off. Windows
then go back to the places they floated at, and can be dragged, resized and snapped to a half or the
whole screen. As the browser gets smaller floating windows slide left over the desktop icons, then
narrow, then overlap, and they shorten to stay above the dock. They go back as it grows again. A
minimized window gives up its space and comes back over the others. A window left hanging off a side
or lying under the dock stays that way until the browser is narrower, or shorter, than it was then.

About, Selected work, Projects, Games,
Resume, Contact, a Terminal, a Browser for the live sites and a Trash are windows. The Terminal is a
small shell over a pretend file tree (`ls`, `cd`, `cat`, `tree`, `open`, `./game`), with Tab completion as zsh does it. Three of them have real URLs: `/`
(About), `/portfolio` (Projects) and `/resume` (Resume). Opening one pushes its route, and a deep link
opens that window in front. The resume renders as HTML from the same source that produces the PDF.

Projects is a file browser. The four sections are folders and each project is a file under its own
name; the bottom bar shows the path the Terminal reads it by. Picking one shows its links and
description beside the list. A double click or Enter visits the site, or opens the source where there
is none. The sidebar lists Selected work and every technology that three or more projects use.
Picking a project plays its drawing, and search matches names, technologies and sections. It all
comes from `content/projects.ts` (`windows/files/tree.ts`).

Under 640px wide, or wherever touch is the main input (phones and tablets, an iPad included), it is
a separate mobile version instead: a phone-style system in the desktop's colours and wallpaper, with
a status bar, weather and clock widgets, a grid of apps and a dock, where the contact form is the
Messages app. Each app opens full screen with a Back button and a home bar, and has its own screens
in `phone/screens/` (grouped lists, a page per project and per job, a small browser) rather than the
desktop window's page. The Terminal and Trash are left out there.

Games is a launcher: the three games down one side, the picked game's page beside it. Play there does
not use the Browser window. It covers the whole page with the game under one slim bar, where Back to
Games keeps the game running and Stop, or closing Games, ends it. Bookmarks and the Terminal still open
games in the Browser. A game's kind and facts are in `content/games.ts`, and restate its blurb.

A game is listed only if its `projects.ts` entry has a `url`, and that site has to allow being framed.
One with no entry in `content/games.ts` still gets its page, without a kind or facts. A hidden game is
silenced by Chromium itself. In every browser its frame is also sent
`{ type: 'jw:visibility', hidden }` with `postMessage`, for the game to quiet itself by.

The weather widget is the one thing the site asks a third party for: the visitor's browser fetches the
Atlanta forecast from [Open-Meteo](https://open-meteo.com/) (no key; the widget links to it as credit).

## Running it

```sh
npm ci        # not npm install -- see the .npmrc note below
npm run dev
```

| Command                | Does                                                     |
| ---------------------- | -------------------------------------------------------- |
| `npm run dev`          | Vite dev server, with the Worker running locally         |
| `npm run build`        | Typecheck and build to `.cloudflare/output/`             |
| `npm run preview`      | Serve the built output                                   |
| `npm test`             | Vitest, once                                             |
| `npm run test:watch`   | Vitest, watching                                         |
| `npm run typecheck`    | `tsc -b`                                                 |
| `npm run lint`         | oxlint                                                   |
| `npm run format`       | Prettier, writing                                        |
| `npm run format:check` | Prettier, checking — this is what CI runs                |
| `npm run resume:fetch` | Pull the latest resume JSON and PDF without a full build |
| `npm run og:build`     | Rebuild the share card (needs Chrome; macOS only)        |
| `npm run deploy`       | Build and deploy to production (CI does this on `main`)  |

CI runs format, lint, typecheck, test and build on every pull request.

## Layout

```
src/client/
  App.tsx              renders the desktop; the path only picks the front window
  main.tsx             BrowserRouter + mount
  desktop/             window manager (a pure reducer), menu bar, dock, icons, wallpaper,
                       terminal commands, desktop.css
  phone/               the phone home screen, its widgets and full-screen apps;
                       thread.ts sends what is written in Messages and Contact
  mail/                the desktop's Contact window, a small mail client
  windows/             About, Selected work, Games, Terminal, Browser, Trash
  components/          Layout, ThemeToggle, VisitLink
  pages/               Portfolio, Resume, NotFound (the bodies of their windows)
  content/             projects.ts, resume.json + resume.ts
  hooks/useDarkMode.ts theme state
  porchfest/           the /porchfest invite page, a separate entry
  holiday/snacks/      the /holiday/snacks/<year>/ snack box pages, a separate entry a year
src/shared/
  pitch.ts             what reads as a pitch, for the page and the Worker
src/worker/
  index.ts             POST /form-submit
  test/                a stub for cloudflare:email and the tests' harness
porchfest/index.html   its HTML entry and share preview
holiday/snacks/2026/index.html  the 2026 snack box page's HTML entry
cloudflare.config.ts   the Worker: assets, bindings, preview URLs
scripts/fetch-resume.ts
scripts/build-og.ts    share card
```

Page content lives in `src/client/content/`, not in components. Adding a portfolio project is an edit to
`projects.ts` and nothing else: `featured: true` puts it in the Selected work window, `art` picks a
drawing from `ProjectArt.tsx` (a card without one is a text card), and a project in the `games`
category appears in the Games window and as a program in the terminal's `games` folder. A project's
`url` opens in the Browser window, so that site has to allow `jacksonwearn.com` to frame it: one that
sends `X-Frame-Options: DENY` shows an empty frame. This site's own entry is the exception. Opening it
from inside itself shows an alert (`AlreadyHere.tsx`) instead.

A window can be far narrower than the browser, so what is inside one lays itself out with container
variants (`@md:`, `@2xl:`), which follow the window, and not `md:` or `lg:`, which follow the browser.

## The resume page

The page renders real HTML, not an embedded PDF. The content comes from
[`jcwearn/resume`](https://github.com/jcwearn/resume), which generates `out/resume.json` from the
same YAML and the same variant filtering that produce the PDF, so the page and the file cannot
disagree about what the resume says.

`scripts/fetch-resume.ts` runs as `prebuild` — on `npm run build`, including the one the deploy
workflow runs, and never on `npm run dev`. It refreshes two committed files:

- `src/client/content/resume.json` — rendered as the page
- `public/resume.pdf` — offered as "View PDF"

Both are committed, and **the fetch never fails the build**. The committed copies decide whether the
page works; the script only tries to make them newer. If GitHub is unreachable, rate-limited, or
serving something unexpected, the build carries on with what is in the repo. It also only writes when
the bytes actually change, so `git status` after a build is a real signal that the resume moved and
wants committing.

Don't edit `src/client/content/resume.json` by hand — the next build overwrites it. Resume content changes
belong in the resume repo's YAML.

## The share card

`public/og.png` is the 1200x630 image iMessage, Slack and LinkedIn show for a link to the site. One
card for the whole site rather than one per route: the pages share a desktop and a subject, and
scrapers do not run JavaScript, so per-route cards would need a prerender step to give each URL its
own `<head>`. The card is the site's own desktop — the topographic wallpaper, the JW monogram and the
About window with the portrait (grayscale, as dark mode renders it), the name and the role line — so a
preview looks like the page it opens.

`scripts/build-og.ts` renders it by screenshotting a small HTML page with the Chrome installed on
this machine. That is why it is **not** part of `npm run build`: the deploy builds on a Linux runner,
and CI builds with no network. The PNG is committed. Rerun it after changing the portrait,
the name or the role line, or the desktop palette, and commit the result:

```sh
npm run og:build
```

It fails loudly rather than shipping a bad card: it reads the dimensions back out of the PNG header
and rejects anything that is not 1200x630 or is over 500KB, the size above which Apple's link
fetcher gives up. `src/client/og.test.ts` closes the remaining gap — that the committed file exists and
matches the URL and dimensions `index.html` advertises. Neither checks whether the card _looks_
right, so look at it.

Sharing `/resume.pdf` previews the PDF itself rather than this card, which is the intent — it is a
direct file link, and no `<meta>` tag affects it.

## The porchfest page

`/porchfest/` is an invite landing page for a Porchfest pregame brunch. It is not part of the app
above. It has its own look, taken from the invite, and it needs its own share preview. Scrapers do
not run JavaScript, so a route in the SPA would always preview as the site's card. It is a second
Vite entry instead: `porchfest/index.html` has the Open Graph tags in it, `vite.config.ts` lists it in
`rollupOptions.input` (for the client environment only), and the Worker's assets serve the built
`porchfest/index.html` at `/porchfest/` with no redirect rules.

The code is in `src/client/porchfest/`, with its own stylesheet (not `src/client/index.css`). The links and the
"What is Porchfest?" text are in `content.ts`. The invite is `public/porchfest/invite.jpg`: the page
shows it, and it is also the share preview, portrait and uncropped. Replace it with a JPEG under
500KB and update `og:image:width` and `og:image:height` if the size changes. `src/client/porchfest/og.test.ts`
fails if they disagree.

## The snack box pages

`/holiday/snacks/2026/` lists what is in that year's holiday snack box, with a link to each recipe. A
QR code in the box opens it, and nothing on the site links to it. It is built the same way as
`/porchfest/`: its own Vite entry (`holiday/snacks/2026/index.html`, listed in `vite.config.ts`)
with its own look, so the `noindex` in its `<head>` is in the HTML a crawler reads.

The page and its look are shared in `src/client/holiday/snacks/`; what a year's box holds is in
`src/client/holiday/snacks/<year>/content.ts`. A new year is a copy of the `2026` folder and of
`holiday/snacks/2026/index.html` under the new year, with its own content and a line in
`vite.config.ts`. Earlier years keep their pages, so their QR codes keep working.

In-progress photos sit under the treats. To add one, drop a web-sized JPEG into
`src/client/holiday/snacks/<year>/photos/`, named with the next number (`02-...jpg`); photos show in
file-name order. Strip the metadata first (`exiftool -all= photo.jpg`; GPS is in it) and bake in any
rotation, since the orientation tag goes with it.

## Deployment

The site is one Worker (`cloudflare.config.ts`): the built SPA as static assets, plus
`src/worker/index.ts` for `POST /form-submit`. `.github/workflows/deploy.yml` runs on every push, and
when a PR is opened or reopened:

- **`main`** deploys to production with `cf deploy`.
- **Any other branch** uploads a Worker version with a preview alias. A preview runs the same code
  with the same bindings, so the Worker refuses `/form-submit` on any hostname but `jacksonwearn.com`
  and `www.jacksonwearn.com`. Preview URLs live on `workers.dev`, outside the zone, and without that
  check every preview could send mail. A preview shows the site; its contact form gets a 404.

Each PR has one preview comment, updated on every push. It gives the commit's own URL, which always
shows that commit, and the branch URL, which moves to the newest one. If the preview fails to deploy,
the comment says so and links the run. Opening a PR deploys its head again, because the push that came
before it had no PR to comment on. PRs from forks get no preview: they run without the deploy secrets.

`workers.dev` itself is off. `jacksonwearn.com` and `www` are the Worker's custom domains, set in
`cloudflare.config.ts`, which provisions their DNS records too. The deploy token, and the GitHub
secrets that hold it, come from `cloudflare-infra`.

A few things about serving the SPA are easy to break:

**Unmatched paths get `index.html`.** `notFoundHandling: 'single-page-application'` is what makes
`/portfolio` and `/resume` work as deep links. The consequence is that unknown paths render the app's
not-found page with a 200 rather than a 404. That is the trade for client-side routing.

**Do not add `public/_redirects` or `public/404.html`.** Neither is needed, and both are a way to
break the fallback above. A `/*` catch-all redirect would shadow `/assets/*` and `/profile.jpg`.

**`public/_headers` is fine; an `/assets/*` rule in it would not be.** `_headers` only decorates
responses and does not route, so the file itself is safe — it sets a one-day `Cache-Control` on
`/og.png`. What it must never grow is an `immutable` rule for `/assets/*`. `_headers` matches by
request path, so that rule would stamp a year onto the reply for an asset that is not there — which,
given the `index.html`-with-a-200 fallback above, is HTML. The edge would then serve a cached page
under a JavaScript filename for a year.

**`/form-submit` runs before the asset lookup** (`runWorkerFirst`), so no file can shadow it.

### The contact form

The desktop's Contact window posts JSON to `/form-submit`. The Worker checks the hostname, then the
`Origin`, then a per-IP rate limit (50 a minute), validates the fields, and sends the message through
the `send_email` binding to one verified destination. A bare `curl` with no body gets a 400: that is
the validation working.

The mail is plain text only and carries the name and message as they were typed. Nothing is escaped,
because plain text renders no markup; an HTML part would have to escape them.

| Response | Meaning                                                                           |
| -------- | --------------------------------------------------------------------------------- |
| `200`    | Sent                                                                              |
| `400`    | Not JSON, a field is missing, or the email address does not parse                 |
| `403`    | `Origin` header present and not in `ALLOWED_ORIGINS`                              |
| `404`    | Not `/form-submit`, or not on `jacksonwearn.com` / `www`                          |
| `405`    | Not a POST                                                                        |
| `422`    | Reads as an SEO or traffic pitch: `{"blocked":"pitch"}` or `{"blocked":"unsure"}` |
| `429`    | Rate limit exceeded for this IP                                                   |
| `500`    | Email Routing rejected the send                                                   |

Search and traffic pitches are turned away. `src/shared/pitch.ts` holds weighted phrases, and the
page and the Worker both run its `weigh()` over the subject and message; a message needs both such a
subject and a sales move to count. The page shows a popup before anything is sent and leaves the text
in the form. A sure pitch cannot be sent. One the check is unsure of can, on the sender's word
(`"notPitch": true`), and the mail then says it was flagged. Signs of a real person, such as hiring or
asking for help, keep that way open. A refusal logs the score and the matched signs, never the words,
name or email, and if the check itself throws, the message is delivered. Rescore real messages as well
as pitches after changing a phrase.

On the phone the form is the Messages app, which posts the same JSON. It shows a message as Sent
before the server has answered, as Delivered only on a `200`, and otherwise as Not delivered with a
Try again button that posts the same fields once more, except after a `422`, which has no Try again. Nothing on the server recognises a repeat, so
if the connection drops after the mail went out but before the answer arrives, trying again sends a
second copy.

On the desktop, Contact is a small mail client (`mail/`) with two folders, New message and Sent. It
sends with the same code and shows the same statuses as Messages, and Command and Return or Control
and Enter sends. The draft and sent messages live above the windows, so they survive closing one and
last until the page reloads; nothing is stored in the browser. A visitor can add a subject, which the
Worker uses as the email's subject (on one line, at most 100 characters) in place
of its usual one.

A missing `Origin` header is allowed, since same-origin posts do not always send one. That check is a
courtesy against casual reuse, not a security boundary; the rate limit is what protects the endpoint.

The sender and recipient addresses are secrets, so they never appear in this public repo. Set them
once; they persist across deploys:

```sh
npx wrangler secret put --name jackson-wearn SENDER_ADDRESS      # must be on a domain verified in Email Routing
npx wrangler secret put --name jackson-wearn RECIPIENT_ADDRESS   # must match the binding's destination
```

That only works once the Worker exists. `cf` refuses to create a Worker whose declared secrets are
unset, and cannot set secrets on one that does not exist, so a first deploy (a new account, or a
renamed Worker) has to supply them in a file, from a laptop, and CI takes over from there:

```sh
printf 'SENDER_ADDRESS=%s\nRECIPIENT_ADDRESS=%s\n' '<sender>' '<recipient>' > .dev.vars.production
npm run build && npx cf deploy --prebuilt --no-provision --secrets-file .dev.vars.production
rm .dev.vars.production
```

For `npm run dev`, copy `.dev.vars.example` to `.dev.vars`. Locally `/form-submit` answers 404,
because the host is `localhost`; the tests in `src/worker/` cover the handler and, in `pitch.test.ts`, what it refuses.

This used to be a separate Worker, `cf-worker-email`. It moved here once the site itself moved off
Pages, which supports neither the `send_email` nor the rate-limiting binding.

## Notes on the toolchain

`.npmrc` sets `legacy-peer-deps=true`, so peer dependencies are not installed automatically. If you
add a package that declares peers, add them explicitly — `@testing-library/dom` is here for exactly
that reason.

Linting is oxlint, not ESLint. ESLint was removed once `typescript-eslint` stopped supporting the
TypeScript version this repo is on; it was failing before it linted anything.

`.node-version` is pinned exact. `setup-node` reads it in CI and in the deploy, so an unpinned
major would let a new release change what CI and production run with no commit saying so.

Blame skips the one wholesale formatting commit:

```sh
git config blame.ignoreRevsFile .git-blame-ignore-revs
```

## License

MIT. See [LICENSE](LICENSE).
