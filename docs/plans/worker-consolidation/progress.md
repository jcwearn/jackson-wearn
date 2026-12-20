# Progress: Fold cf-worker-email into jackson-wearn

## Current Status: In Progress

| Phase                       | Status      | Updated    | Notes                                                                                  |
| --------------------------- | ----------- | ---------- | -------------------------------------------------------------------------------------- |
| 1. cloudflare-infra prep    | Complete    | 2026-12-20 | jcwearn/cloudflare-infra#87, applied: Workers deploy token (keeps Pages Write for now) |
| 2. This repo becomes Worker | Complete    | 2026-12-20 | #447. First deploy was from a laptop with --secrets-file (see handoff)                 |
| 3. Cutover                  | In Review   | 2026-12-20 | jcwearn/cloudflare-infra#88 (apply first), then this PR adds `domains`                 |
| 4. Retire old pieces        | Not Started | —          | Portfolio entry, infra cleanup, archive cf-worker-email + mirror                       |

## Handoff Notes

- Phases 1 and 2 are done. The `jackson-wearn` Worker exists with both secrets set, and CI deploys it
  from `main` (run 50660344402, attempt 2).
- The first `main` deploy failed: `cf` will not create a Worker whose declared secrets are unset, and
  cannot set secrets before the Worker exists. It was fixed with one laptop deploy using
  `--secrets-file`; the README now says so.
- Phase 3 order: apply cloudflare-infra#88 (removes the Pages domains, the two CNAMEs and the
  cf-worker-email route, and adds preview-URL drift detection), then merge this PR right away. The site
  is down in between: the attach fails while the old CNAMEs exist, so the two cannot overlap.
- Checks after the cutover: `curl -I https://jacksonwearn.com/resume` and `https://www.jacksonwearn.com/`
  → 200; a bare `curl -X POST https://jacksonwearn.com/form-submit` → 400; a real form submission
  arrives.
- Phase 4: repoint the cf-worker-email portfolio entry at `src/worker` here and drop it from
  `MIRRORED`. In infra, drop cf-worker-email from the subdomain set, along with its token and secret,
  and Pages Write from the jackson-wearn token, and retire the Pages project. The user archives
  cf-worker-email and its mirror.
- Non-navigation requests for missing files still get `index.html` with a 200 (checked under `vite
preview`), the same as Pages did. The `_headers` warning in the README still applies.
