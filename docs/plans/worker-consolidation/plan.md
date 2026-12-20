# Plan: Fold cf-worker-email into jackson-wearn

## Context

jackson-wearn is a Vite SPA on Cloudflare **Pages**. The contact form posts to `/form-submit`, which is served by a separate Worker in the private `cf-worker-email` repo (mirrored to `cf-worker-email-public`) through a zone route that `cloudflare-infra/workers.tf` owns. wedding-hq already shows the target shape: one Worker that serves the SPA as static assets and the API from `src/worker`, configured with `cloudflare.config.ts` + `cf` + `@cloudflare/vite-plugin`.

Pages Functions can't hold `send_email` or rate-limit bindings, so to merge the two, the site moves from Pages to **Workers Static Assets**. CLAUDE.md currently says this isn't worth doing for the form alone; the user has decided to do it, and the docs get rewritten to match.

Decisions (from the user):

- **Layout:** full wedding-hq pattern: `src/client/`, `src/worker/`, `cloudflare.config.ts`, `cf`, vitest projects.
- **Previews:** keep a preview per branch through Workers preview URLs. workers.dev stays **off**, and the Worker refuses `/form-submit` on any host other than `jacksonwearn.com` and `www.jacksonwearn.com`, so a preview can never send mail.
- **Old repo:** archive `cf-worker-email` and its mirror, and point the portfolio entry at this repo.

This touches two repos and needs a DNS cutover, so the first step creates `docs/plans/worker-consolidation/{plan.md,progress.md}` in this repo (per the planning rule) and tracks the phases there.

## Phases

### Phase 1: cloudflare-infra prep (separate PR in `../cloudflare-infra`, applied before Phase 2 deploys)

- `tokens.tf`: give `jackson-wearn` a Workers deploy token shaped like `cf_worker_email` (Workers Scripts write on the account; Workers Routes and custom domains on the jacksonwearn.com zone), and stop issuing it a Pages-only token. Update the `github-secrets.tf` map entry and `outputs.tf:34` to match.
- `workers.tf`: add `"jackson-wearn"` to `cloudflare_workers_script_subdomain.this` with `enabled = false` and previews enabled (check the provider attribute name, e.g. `previews_enabled`).
- Leave the DNS, the Pages domains and the cf-worker-email route alone for now (Phase 3).
- Accept: `tofu plan` shows only the token, secret and subdomain changes.

### Phase 2: This repo becomes a Worker (main PR, no custom domains yet)

Restructure:

- `git mv` the app into `src/client/` (components, pages, content, hooks, porchfest, main.tsx, App.tsx, index.css, tests, vitest.setup.ts). Update `index.html` and `porchfest/index.html` script srcs, the `scripts/fetch-resume.ts` output path (`src/client/content/resume.json`), `.prettierignore`, and the paths in `og.test.ts` and `src/porchfest/og.test.ts`.
- Port `cf-worker-email/src/index.ts` → `src/worker/index.ts`, its tests → `src/worker/index.test.ts`, and `test-stubs/cloudflare-email.ts` → `src/worker/test/cloudflare-email.ts` (it has to be under `src/`, or vitest never collects the tests). Keep their explanatory comments.
- **New behaviour:** `/form-submit` returns 404 unless `new URL(request.url).hostname` is `jacksonwearn.com` or `www.jacksonwearn.com`. Write the regression tests first: a request on a preview or workers.dev host gets 404 and `send` is never called; production hosts work as before. Also: any path other than /form-submit that reaches the Worker → `env.ASSETS.fetch(request)`, or a plain 404 (run_worker_first means only /form-submit should get there).

Config (modelled on `../wedding-hq/cloudflare.config.ts`, `vite.config.ts`, `vitest.config.ts`, `tsconfig.worker.json`):

- `cloudflare.config.ts`: name `jackson-wearn`, entry `src/worker/index.ts`, `workersDev: false`, `previewUrls: true`, assets `{ notFoundHandling: 'single-page-application', runWorkerFirst: ['/form-submit'] }`, `send_email` CONTACT_INBOX → `contact@wearn.dev`, a rate-limit binding (50 per 60s), `ALLOWED_ORIGINS` text, and `SENDER_ADDRESS`/`RECIPIENT_ADDRESS` as `bindings.secret()`. No `domains` yet. Check which `cf/config` helpers exist for ratelimit and send_email (both appear in `node_modules/cf/dist`).
- Delete `wrangler.jsonc` (Pages config).
- `vite.config.ts`: add `cloudflare({ remoteBindings: false })`. Keep the porchfest `rollupOptions.input`, and check that `/porchfest/` is still served from the client output.
- `vitest.config.ts`: two projects. **client** is today's jsdom config with `src/client/**`. **worker** runs in node with the `cloudflare:email` alias to the stub, keeping cf-worker-email's plain-vitest approach.
- `tsconfig.json` + new `tsconfig.worker.json` (`.cloudflare/types`, `src/worker`). `tsconfig.app.json` includes `src/client`.
- `package.json`: `build` = `cf workers types && tsc -b && vite build` (keep `prebuild`), `typecheck` the same, and add `cf-typegen` and `deploy`. New deps, to confirm at approval: `@cloudflare/vite-plugin`, `cf`, `@cloudflare/workers-types`, `mimetext`, `validator`, `@types/validator`. `.npmrc` has legacy-peer-deps, so list any peers explicitly.
- `.gitignore` / `.prettierignore` / `.oxlintrc.json`: add `.cloudflare`, `.wrangler`, `.dev.vars`. Add `.dev.vars.example`.

Deploy workflows:

- `deploy.yml`: replace the shared Pages workflow with a local Worker deploy shaped like wedding-hq's. Push to `main` → `npm run build` → `cf deploy --prebuilt`. Other branches → `versions upload --preview-alias <branch-slug>` (check that `cf` supports it, or use `wrangler`) and comment the preview URL on the PR. Add `workflow_call` (input: ref).
- `refresh-resume.yml`: its `deploy:` job calls this repo's `deploy.yml` instead of `cloudflare-pages-deploy.yaml`.
- `ci.yml` stays unchanged; the build runs without credentials.

Docs: rewrite the Deployment, contact-form and toolchain sections of README.md and CLAUDE.md. The `_redirects`/`404.html` warnings get re-explained for Workers assets (`_headers` is still honoured), and the Layout tree changes.

Accept: all five CI commands pass locally. A branch push produces a preview where the SPA, deep links, `/porchfest/` and `/og.png` headers work, and `/form-submit` returns 404 there.

Secrets (the user runs these; the values stay out of the repo and out of this session): `npx cf secret put SENDER_ADDRESS` / `RECIPIENT_ADDRESS` on the `jackson-wearn` Worker.

### Phase 3: Cutover (infra PR + small repo PR, done back to back; a few minutes of downtime are expected)

1. cloudflare-infra: remove the apex and www CNAMEs to `jackson-wearn.pages.dev`, the `cloudflare_pages_domain` entries for jacksonwearn.com and www, and `cloudflare_workers_route.jacksonwearn_com_cf_worker_email`. Apply.
2. This repo: add `domains: ['jacksonwearn.com', 'www.jacksonwearn.com']` to `cloudflare.config.ts`, merge, and let main deploy.

- Accept: `curl -I https://jacksonwearn.com/resume` → 200. A real form submission arrives. A bare `curl -X POST https://jacksonwearn.com/form-submit` → 400.

### Phase 4: Retire the old pieces

- This repo: in `src/client/content/projects.ts`, point the cf-worker-email entry's `source` at `https://github.com/jcwearn/jackson-wearn/tree/main/src/worker` and reword it. Remove it from the `MIRRORED` allowlist if it is listed there.
- cloudflare-infra: drop `cf-worker-email` from the subdomain set, its token, and its secret-map entry. Remove the `jackson-wearn` Pages project (it may need a `prevent_destroy` lift or a `removed` block).
- The user does these by hand: archive `cf-worker-email` and `cf-worker-email-public` on GitHub, and delete the old `cf-worker-email` Worker script and the Pages project in the dashboard if tofu doesn't.

## Risks / things to check during Phase 2

- A Workers script named `jackson-wearn` while a Pages project of the same name exists: confirm there is no name clash, or pick a different Worker name.
- Preview URLs with `workers_dev: false`: confirm Cloudflare allows this combination.
- `cf` CLI support for preview aliases and for the ratelimit and send_email bindings.

## Verification

- `npm run format:check && npm run lint && npm run typecheck && npm test && npm run build`
- `npm run dev`: the SPA loads; posting to `/form-submit` on localhost gets 404, because of the host gate. Worker behaviour is covered by the unit tests.
- Preview URL checks (Phase 2) and production curl plus a real submission (Phase 3), as listed above.
- Commits and PRs carry no Claude attribution (per memory).
