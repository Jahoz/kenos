import { defineConfig } from 'vitest/config';

// Vitest reads vite.config.ts and adds its own block here. The pure law
// is tested in node; the sheets, when they come, will want a DOM.
export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
