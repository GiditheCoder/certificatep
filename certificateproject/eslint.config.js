import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

const shared = {
  extends: [js.configs.recommended, reactHooks.configs['recommended-latest'], reactRefresh.configs.vite],
  languageOptions: {
    ecmaVersion: 2022,
    globals: globals.browser,
    parserOptions: { ecmaFeatures: { jsx: true }, sourceType: 'module' },
  },
}

export default defineConfig([
  globalIgnores(['dist']),
  {
    // Config files only: all app code is TypeScript.
    files: ['**/*.{js,jsx}'],
    ...shared,
    rules: {
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]' }],
    },
  },
  {
    files: ['**/*.{ts,tsx}'],
    ...shared,
    extends: [...shared.extends, ...tseslint.configs.recommended],
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      '@typescript-eslint/consistent-type-imports': 'error',
    },
  },
])
