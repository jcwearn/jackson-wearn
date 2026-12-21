# Working in this repo

Personal site: React 19 + TypeScript on Vite 8, Tailwind v4, react-router 8, served by one Cloudflare
Worker (static assets plus `POST /form-submit`). Small on purpose. Read `README.md` first — this file covers what is easy to get wrong rather
than repeating what is already there.

## Before committing

```sh
npm run format:check && npm run lint && npm run typecheck && npm test && npm run build
```

That is exactly what CI runs, in that order. `npm ci`, not `npm install`, for a clean tree.

## Things that will bite you

**`public/_redirects` and `public/404.html` must not exist.** The Worker's assets run in
single-page-application mode (`cloudflare.config.ts`): unmatched paths get `index.html`, which is what
makes `/portfolio` and `/resume` work as deep links. Neither file is needed, and a `_redirects` with a
`/*` rule would shadow `/assets/*` and `/profile.jpg`. The sibling `borderline` repo does have a
`404.html` — correct there, wrong here. Don't copy it across.

**`/form-submit` only sends from `jacksonwearn.com` and `www`.** Every branch gets a preview URL on
`workers.dev`, running the same Worker with the same `send_email` binding, outside the zone. The
hostname check at the top of `src/worker/index.ts` is the only thing that stops a preview from
sending mail. Don't loosen it to make the form work on a preview or on `localhost`.

**`useDarkMode` must be called exactly once per tree.** It mirrors its state onto `localStorage` and
a class on `documentElement`. Two callers get two independent `useState`s writing the same globals and
diverge on the first toggle. `Layout` is the single caller; everything else takes the value as a prop.

**`src/client/index.css` has no global `a` rules, deliberately.** They were removed because they coloured
every link Vite-template blue, including nav links, with no obvious cause. Style links locally.

**`src/client/content/resume.json` is generated.** It is refreshed on every build and is in `.prettierignore`
— without that, Prettier reformats it, the next build writes the generator's formatting back, and
`format:check` fails in between. Content changes go in the resume repo's YAML, which also produces
the PDF.

**`public/og.png` is generated and committed.** `npm run og:build` renders it with the local Chrome;
`npm run build` does not, because the deploy builds on a Linux runner. Change `public/profile.jpg`,
the name or role line in `AboutWindow.tsx`, or the desktop palette in `desktop.css`, and the card silently disagrees with the site until
someone reruns it. `src/client/og.test.ts` catches a missing or wrong-sized file, not a stale one.

**A test outside `src/client/` or `src/worker/` does not run.** `vitest.config.ts` has two projects,
`client` (jsdom, `src/client/**/*.test.{ts,tsx}`) and `worker` (node, `src/worker/**/*.test.ts`),
so `scripts/build-og.test.ts` would be collected by nothing and pass forever by never running. That
is why the share-card test lives at `src/client/og.test.ts` with no `og.ts` beside it. The same goes for
a test beside `src/shared/`: what is there is tested through the client and the Worker.

**`.npmrc` sets `legacy-peer-deps=true`.** Peer dependencies are not installed automatically, so a
package that declares peers needs them listed explicitly.

## Conventions

Page content lives in `src/client/content/`, not in components — `projects.ts` is the model. Adding a
portfolio project should be a data edit and nothing else.

Tests assert behaviour, not markup. `aria-current`, roles and accessible names over class strings.
There are no snapshot tests and adding one wants a reason. Worth testing: the dark-mode hook, routing,
content-module invariants. Not worth testing: static JSX, Tailwind classes.

Formatting is Prettier with the repo's config, pinned exact. The one wholesale reformat is recorded in
`.git-blame-ignore-revs`; if another ever happens, land it alone and record the SHA in a follow-up,
because a squash merge rewrites the SHA a same-PR entry would have recorded.

## Portfolio links

Some `projects.ts` entries are private repos published as `-public` snapshot mirrors; others are
simply public repos and have no suffix. The test does not require the suffix — it holds a `MIRRORED`
allowlist and fails only when an entry links the private original of a repo that has a mirror. That
is the case worth catching: a private repo returns 200 to its owner, so the link reads as correct in
review and 404s for every visitor. Add a repo to that list when you give it a mirror, and only add a
project here once a logged-out visitor can open the link.

## The contact form

It works. It posts JSON to `/form-submit`, handled by `src/worker/index.ts` in this repo's Worker,
which checks the host, the origin and a per-IP rate limit, validates, and sends mail. A bare `curl`
returning 400 is it correctly rejecting an empty body, not a bug. On `localhost` and on preview URLs
it answers 404, by design (see above).

Its tests run in plain Node against stubbed bindings, not in workerd: `cloudflare:email` is aliased to
`src/worker/test/cloudflare-email.ts`, which records what the Worker built. Type the tests against that
stub, not against `cloudflare:email`.

It used to be the separate `cf-worker-email` Worker. It moved here when the site moved off Pages,
whose Functions support neither `send_email` nor rate-limiting bindings.
