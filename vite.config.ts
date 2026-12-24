import { cloudflare } from '@cloudflare/vite-plugin'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // Builds the Worker beside the SPA and runs it under `npm run dev`. Remote
    // bindings off: send_email and the rate limiter both run locally, so the dev
    // server needs no Cloudflare login.
    cloudflare({ remoteBindings: false }),
  ],
  environments: {
    // The client environment only. Set at the top level, the inputs reach the
    // Worker's build too, which then tries to bundle the HTML as modules.
    client: {
      build: {
        rollupOptions: {
          // /porchfest is its own HTML entry, not a route, so its share preview
          // can live in the served <head>. See porchfest/index.html. Each
          // year's /holiday/snacks/<year>/ page is one too, so its noindex is
          // in the HTML a crawler reads.
          input: {
            main: 'index.html',
            porchfest: 'porchfest/index.html',
            'holiday-snacks-2026': 'holiday/snacks/2026/index.html',
          },
        },
      },
    },
  },
})
