import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

/** Keeps a folder from importing what it must stay independent of (docs/ARCHITECTURE.md). */
const boundary = (files, banned, message) => ({
  files,
  rules: { 'no-restricted-imports': ['error', { patterns: [{ group: banned, message }] }] },
});

export default defineConfig(
  { ignores: ['dist', 'test-results', 'playwright-report'] },
  js.configs.recommended,
  tseslint.configs.recommended,
  // TypeScript already checks undefined names, and knows the browser and Node globals.
  { files: ['**/*.ts', '**/*.tsx'], rules: { 'no-undef': 'off' } },
  { files: ['scripts/*.mjs', '*.js'], languageOptions: { globals: { console: 'readonly', process: 'readonly' } } },
  {
    files: ['src/ui/**'],
    extends: [reactHooks.configs.flat.recommended],
    // Three effects reset local state on purpose (typed text, the gate's cuts, a closing window). They work and are tested.
    rules: { 'react-hooks/set-state-in-effect': 'off' },
  },
  boundary(['src/core/**', 'src/content/**', 'src/challenges/**'], ['phaser', 'react', 'react-dom', '**/game/**', '**/ui/**'], 'Rules, content and state stay free of the engine and the interface.'),
  boundary(['src/game/**'], ['react', 'react-dom', '**/ui/**'], 'The world and the interface talk only through src/core.'),
  boundary(['src/ui/**'], ['phaser', '**/game/**'], 'The world and the interface talk only through src/core.'),
);
