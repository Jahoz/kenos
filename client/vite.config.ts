import { defineConfig } from 'vite';

// The client's build. Hash routes ("#/…", the links in circulation —
// D3) and any static host: the base stays relative.
export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    sourcemap: false,
    rollupOptions: {
      output: {
        // three.js on a line of its own: the sky is the heaviest thing
        // the page carries, and the budget measures it as such
        // (scripts/check-budget.mjs). The ether's client library on
        // another, whoever loads it (the ether's door, the guardian's).
        // Rolldown's own grammar.
        codeSplitting: {
          groups: [
            { name: 'three', test: /node_modules[\\/]three[\\/]/ },
            { name: 'supabase', test: /node_modules[\\/]@supabase[\\/]/ },
          ],
        },
      },
    },
  },
});
