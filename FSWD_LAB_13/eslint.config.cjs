module.exports = [{
  files: ['**/*.js', '**/*.jsx'],
  ignores: ['public/js/app.bundle.js', '.runner/**', '.deploy/**'],
  languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
  rules: {
    'no-unreachable': 'error', 'no-dupe-keys': 'error',
    'no-duplicate-case': 'error', 'no-func-assign': 'error',
    'no-constant-binary-expression': 'error', 'valid-typeof': 'error'
  }
}];
