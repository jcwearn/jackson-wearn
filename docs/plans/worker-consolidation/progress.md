# Progress: Fold cf-worker-email into jackson-wearn

## Current Status: In Progress

| Phase                       | Status      | Updated    | Notes                                                                                  |
| --------------------------- | ----------- | ---------- | -------------------------------------------------------------------------------------- |
| 1. cloudflare-infra prep    | Complete    | 2026-12-20 | jcwearn/cloudflare-infra#87, applied: Workers deploy token (keeps Pages Write for now) |
| 2. This repo becomes Worker | In Review   | 2026-12-20 | This PR. No custom domains yet, so merging does not move production traffic            |
| 3. Cutover                  | Not Started | —          | Infra removes Pages domains, CNAMEs, old route; repo adds `domains`                    |
| 4. Retire old pieces        | Not Started | —          | Portfolio entry, infra cleanup, archive cf-worker-email + mirror                       |

## Handoff Notes

- Order matters. Apply #87 before this PR's first deploy: the old Pages-only token cannot deploy a
  Worker. The first deploy has to come from `main`, because `versions create` (previews) needs the
  script to exist. So this PR's own preview job fails until then.
- After the first `main` deploy, set `SENDER_ADDRESS` and `RECIPIENT_ADDRESS` on the `jackson-wearn`
  Worker (README, "The contact form"). Until Phase 3 nothing routes to it, so that is not urgent.
- Between merging this and Phase 3, jacksonwearn.com is still the Pages project, and nothing deploys to
  it anymore. Do Phase 3 soon after.
- The `cloudflare_workers_script_subdomain` entry for `jackson-wearn` (enabled = false,
  previews_enabled = true) was moved out of #87, because the script must exist first. Add it in the
  Phase 3 infra PR. The config's `workersDev: false` / `previewUrls: true` already set the same
  values on every deploy; the infra resource detects drift between deploys.
- In Phase 3, remove the `cloudflare_pages_domain` entries and the two CNAMEs before the deploy
  that adds `domains`, or the custom-domain attach fails on the existing records.
- Non-navigation requests for missing files still get `index.html` with a 200 (checked under `vite
preview`), the same as Pages did. The `_headers` warning in the README still applies.
