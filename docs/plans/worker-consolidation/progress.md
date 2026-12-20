# Progress: Fold cf-worker-email into jackson-wearn

## Current Status: Complete

| Phase                       | Status   | Updated    | Notes                                                                                                   |
| --------------------------- | -------- | ---------- | ------------------------------------------------------------------------------------------------------- |
| 1. cloudflare-infra prep    | Complete | 2026-12-20 | jcwearn/cloudflare-infra#87, applied: Workers deploy token (keeps Pages Write for now)                  |
| 2. This repo becomes Worker | Complete | 2026-12-20 | #447. First deploy was from a laptop with --secrets-file (see handoff)                                  |
| 3. Cutover                  | Complete | 2026-12-20 | cloudflare-infra#88 + #448. Pages, deep links, www, TLS, 400/403 and a real form submission all checked |
| 4. Retire old pieces        | Complete | 2026-12-20 | cloudflare-infra#89 applied, #449 merged, old Worker deleted, cf-worker-email and its mirror archived   |

## Handoff Notes

Done. jacksonwearn.com and www are served by the `jackson-wearn` Worker: the SPA plus `/form-submit`.
The Pages project, the `cf-worker-email` Worker and its deploy token are gone, and `cf-worker-email`
and `cf-worker-email-public` are archived.

Things worth knowing later:

- A brand-new Worker with declared secrets cannot be created by CI: `cf` refuses to deploy it with the
  secrets unset, and cannot set them before it exists. The first deploy needs `--secrets-file` from a
  laptop; the README covers it.
- Preview URLs are on workers.dev. The hostname gate in `src/worker/index.ts` is what keeps them from
  sending mail.
- `cf` prints version and preview URLs on stderr (deploy.yml captures `2>&1`).
