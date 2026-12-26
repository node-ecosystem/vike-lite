import solidPlugin from '@solidjs/vite-plugin'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [solidPlugin({ refresh: false })],
  test: {
    environment: 'jsdom',
    setupFiles: ['./test/jest-dom.setup.ts']
  }
})
