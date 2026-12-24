import { bindings, defineConfig } from 'cf/config'

// One Worker: the SPA as static assets, and /form-submit (src/worker/index.ts),
// which used to be the separate cf-worker-email Worker. Pages could not hold
// this -- Pages Functions support neither send_email nor rate-limit bindings.
export default defineConfig({
  worker: {
    name: 'jackson-wearn',
    entrypoint: 'src/worker/index.ts',
    compatibilityDate: '2026-12-01',
    observability: { enabled: true },

    // No *.workers.dev hostname. cf-worker-email answered on its workers.dev
    // URL as readily as on its real route -- a second front door with the same
    // ability to send mail, outside the zone where no WAF or rate-limiting rule
    // could see it.
    //
    // Preview URLs ARE on, for a preview per branch (the thing Pages gave for
    // free). They are on workers.dev too, which is why src/worker/index.ts
    // refuses /form-submit on any hostname but jacksonwearn.com and www. A
    // preview serves the site and nothing that sends.
    workersDev: false,
    previewUrls: true,

    // The Worker owns both hostnames end to end: a custom domain provisions the
    // DNS record, the certificate and the route as one unit, which is why
    // cloudflare-infra deliberately has no record for either.
    domains: ['jacksonwearn.com', 'www.jacksonwearn.com'],

    // Unmatched navigations get index.html with a 200, which is what makes
    // /portfolio and /resume work as deep links. /porchfest/ and
    // /holiday/snacks/<year>/ are their own built HTML entries and are matched
    // as assets before the fallback applies.
    //
    // runWorkerFirst sends /form-submit to the Worker ahead of the asset
    // lookup, so a file that happened to share the path could never shadow it.
    assets: {
      notFoundHandling: 'single-page-application',
      runWorkerFirst: ['/form-submit'],
    },

    env: {
      // Delivers to one verified destination on a domain I own, which forwards
      // to the real inbox through Email Routing. Restricting it stays: without
      // it this Worker could mail any address verified on the account.
      CONTACT_INBOX: bindings.sendEmail({ destinationAddress: 'contact@wearn.dev' }),
      // Per client IP; see rateLimitKey in src/worker/index.ts.
      RATE_LIMITER: bindings.rateLimit({
        namespace: '1001',
        simple: { limit: 50, period: 60 },
      }),
      // Public information: the origins allowed to post the form.
      ALLOWED_ORIGINS: bindings.text('https://jacksonwearn.com,https://www.jacksonwearn.com'),
      // Secrets, so the addresses never appear in this public repo. Set once by
      // a person (see the README); locally they come from .dev.vars.
      SENDER_ADDRESS: bindings.secret(),
      RECIPIENT_ADDRESS: bindings.secret(),
    },
  },
})
