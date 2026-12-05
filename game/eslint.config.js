import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig([
  // src/vendor: third-party code kept as it was taken (README.md there).
  globalIgnores(['dist/', 'test-results/', 'playwright-report/', 'src/vendor/']),
  {
    // Rules that need type information (unbound methods, forgotten awaits) catch whole classes of
    // ActionScript-to-TypeScript porting mistakes, so every TypeScript file is linted with types.
    files: ['**/*.ts'],
    extends: [js.configs.recommended, tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // The Flash layer takes parameters of Flash's signatures that it does not use (useWeakReference, ...):
      // they are named with a leading underscore.
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    // Ported ActionScript writes out every local's ActionScript default before the code assigns it
    // (`let _loc5_ = NaN;`, docs/port-conventions.md, "Values"), which this rule reports.
    files: ['src/game/**/*.ts', 'src/fl/**/*.ts', 'src/lib/**/*.ts'],
    rules: {
      'no-useless-assignment': 'off',
    },
  },
  {
    files: ['**/*.js', '**/*.mjs'],
    extends: [js.configs.recommended],
    languageOptions: { globals: globals.node },
  },
]);
