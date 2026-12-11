import js from '@eslint/js'
import globals from 'globals'
import react from 'eslint-plugin-react'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'

export default [
  { ignores: ['dist', 'node_modules', 'backend/node_modules', 'backend/pages/collection-ui', '.local-dev'] },
  // Flat config yalnızca .js/.mjs/.cjs dosyalarına bakar; arayüz kodu .jsx olduğu için açıkça eklenir.
  { files: ['**/*.{js,jsx,mjs,cjs}'] },
  js.configs.recommended,
  react.configs.flat.recommended,
  {
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: { ...globals.browser, ...globals.node },
    },
    settings: { react: { version: 'detect' } },
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      // The two classic hook rules; the React Compiler rules in react-hooks v7 are not adopted yet.
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      'react/prop-types': 'off',
      'react/react-in-jsx-scope': 'off',
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },
  // Uygulamanın giriş dosyası bir şey dışa aktarmaz; hızlı yenileme uyarısı burada anlamsız.
  { files: ['src/independent/main.jsx'], rules: { 'react-refresh/only-export-components': 'off' } },
]
