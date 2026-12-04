// Catches the class of bugs introduced by module splits: missing imports/exports and duplicate imports.
// Run: npx eslint js/   (CI installs eslint + globals on the fly, see .github/workflows/lint.yml)
import globals from 'globals';

export default [
  {
    files: ['js/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: { ...globals.browser }
    },
    rules: {
      'no-undef': 'error',
      'no-redeclare': 'error',
      'no-dupe-keys': 'error',
      'no-unused-vars': ['warn', { args: 'none', caughtErrors: 'none' }]
    }
  }
];
