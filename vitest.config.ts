import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// Deliberately separate from vite.config.ts. Keeping test config out of the
// build config keeps the conflict surface small for branches that touch the
// build (the bachelor-party page adds a rollupOptions.input there), and keeps
// the Cloudflare plugin, which wants to start workerd, out of the test run.
//
// Two projects:
//
// - client: the SPA in jsdom.
//
// - worker: the /form-submit handler in plain Node with stubbed bindings, not
//   @cloudflare/vitest-plugin. Its Env is hand-written and structurally minimal
//   ({ send } and { limit }), so a plain object satisfies it, and everything
//   worth testing is control flow and string handling -- nothing where workerd
//   and Node diverge. The one workerd-only symbol, EmailMessage from
//   `cloudflare:email`, is aliased to a stub that records its constructor
//   arguments, which is what makes the MIME assertions possible. Stubs also
//   make the sharp cases cheap: `{ success: false }` is one line, where driving
//   the real limiter to refuse takes 51 requests.
//
// Both include patterns sit under src/: a test anywhere else is collected by
// nothing and passes forever by never running.
export default defineConfig({
  test: {
    projects: [
      {
        plugins: [react()],
        test: {
          name: 'client',
          include: ['src/client/**/*.test.{ts,tsx}'],
          environment: 'jsdom',
          setupFiles: ['./src/client/vitest.setup.ts'],
          globals: false,
        },
      },
      {
        resolve: {
          alias: {
            // fileURLToPath, not URL.pathname: pathname keeps a space in the
            // checkout path as %20, and the stub is then never found.
            'cloudflare:email': fileURLToPath(
              new URL('./src/worker/test/cloudflare-email.ts', import.meta.url),
            ),
          },
        },
        test: {
          name: 'worker',
          include: ['src/worker/**/*.test.ts'],
          environment: 'node',
        },
      },
    ],
  },
})
