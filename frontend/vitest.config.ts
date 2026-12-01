import { defineConfig } from 'vitest/config'
import tsconfigPaths from 'vite-tsconfig-paths'
import viteReact from '@vitejs/plugin-react'

// Separate from vite.config.ts on purpose: the TanStack Start plugin is not
// needed (and gets in the way) when unit testing components in jsdom.
export default defineConfig({
  plugins: [tsconfigPaths({ projects: ['./tsconfig.json'] }), viteReact()],
  test: {
    environment: 'node', // pure logic tests; component tests opt in to jsdom
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
