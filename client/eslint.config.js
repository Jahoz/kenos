// @ts-check
import js from '@eslint/js';
import globals from 'globals';
import nounsanitized from 'eslint-plugin-no-unsanitized';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist/', 'coverage/', 'node_modules/'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  // The scripts and the configs run in node, not in the page.
  {
    files: ['scripts/**', 'tool/**', '*.config.{js,ts}'],
    languageOptions: { globals: globals.node },
  },
  // The DOM is a surface the Flutter app never had: every user content
  // — a revelation, a trace, a poem line, a vestige, a whisper — goes
  // through textContent, never innerHTML (docs/PORT_WEB_V4.md, §5.3).
  // The rule catches a dynamic value handed to the HTML sinks; a literal
  // is left alone.
  nounsanitized.configs.recommended,
);
