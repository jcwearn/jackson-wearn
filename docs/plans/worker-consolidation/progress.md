# Progress: Fold cf-worker-email into jackson-wearn

## Current Status: In Progress (Phase 4 in review)

| Phase                       | Status    | Updated    | Notes                                                                                                   |
| --------------------------- | --------- | ---------- | ------------------------------------------------------------------------------------------------------- |
| 1. cloudflare-infra prep    | Complete  | 2026-12-20 | jcwearn/cloudflare-infra#87, applied: Workers deploy token (keeps Pages Write for now)                  |
| 2. This repo becomes Worker | Complete  | 2026-12-20 | #447. First deploy was from a laptop with --secrets-file (see handoff)                                  |
| 3. Cutover                  | Complete  | 2026-12-20 | cloudflare-infra#88 + #448. Pages, deep links, www, TLS, 400/403 and a real form submission all checked |
| 4. Retire old pieces        | In Review | 2026-12-20 | cloudflare-infra#89 + this PR. Archiving and deleting the old Worker are manual                         |

## Handoff Notes

- jacksonwearn.com and www are served by the `jackson-wearn` Worker. The contact form delivers.
- Phase 4, in order:
  1. Apply cloudflare-infra#89. It destroys cf-worker-email's token, repo secrets and workers.dev
     entry, and the jackson-wearn Pages project, and drops Pages Write from jackson-wearn's token.
  2. Delete the old `cf-worker-email` Worker in the dashboard. Nothing routes to it any more.
  3. Archive `jcwearn/cf-worker-email` and `jcwearn/cf-worker-email-public`. Do this only after step 1:
     GitHub refuses to delete secrets from an archived repo.
- The portfolio's cf-worker-email entry is gone. Its description went into this site's own entry, which
  already links this repo, and the test requires a unique repo-root `source` per project.
  `cf-worker-email` stays in `MIRRORED`: the private original still exists, so the guard still applies.
- The first deploy of a new Worker with secrets needs `--secrets-file` from a laptop; the README covers it.
