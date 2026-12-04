import path from 'node:path';
import { fileURLToPath } from 'node:url';

import antfu from '@antfu/eslint-config';
import betterTailwindcss from 'eslint-plugin-better-tailwindcss';
import i18nJsonPlugin from 'eslint-plugin-i18n-json';
import reactCompiler from 'eslint-plugin-react-compiler';
import testingLibrary from 'eslint-plugin-testing-library';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const RESTRICTED_IMPORT_PATHS = [
  { name: 'tailwind-variants', importNames: ['cn', 'tv'], message: 'Use @/lib/cn (merge config knows the custom tokens).' },
  { name: 'tailwind-merge', message: 'Use cn from @/lib/cn.' },
];
const DESTRUCTIVE_DB_IMPORTS = {
  group: ['**/sqlite', '**/sqlite/db', '**/sqlite/seed', '**/sqlite/mock-data'],
  importNames: ['dropDb', 'seedDefaults', 'mockData'],
  message: 'Drops or rewrites real user data; only lib/dev, lib/sqlite and test-utils may import it.',
};
const DATA_LAYER_SYNTAX = [{
  selector: 'Property[key.name=\'queryKey\']:not(:has(Identifier[name=\'queryKeys\']))',
  message: 'Build queryKey from queryKeys in @/lib/data/query-keys.',
}, {
  selector: 'Property[key.name=\'queryKey\'] > ArrayExpression',
  message: 'Add the key to queryKeys in @/lib/data/query-keys.',
}, {
  selector: 'CallExpression[callee.property.name=\'invalidateQueries\']',
  message: 'Use invalidateFor(queryClient, entity) and extend INVALIDATION_RULES in @/lib/data/invalidation.',
}];
const REACT_IN_QUERIES = ['react', 'react-native', '@tanstack/react-query', 'expo-router'].map((name) => ({
  name,
  message: 'queries.ts holds plain async (db, ...) functions; put React code in hooks.ts.',
}));

export default antfu(
  {
    // Enable React and TypeScript support
    react: true,
    typescript: true,

    // Disable JSON processing for translation files (handled by i18n-json plugin)
    jsonc: false,

    // Use ESLint Stylistic for formatting
    stylistic: {
      indent: 2,
      quotes: 'single',
      semi: true,
    },

    // Global ignores
    ignores: [
      'dist/*',
      'node_modules',
      '__tests__/',
      'coverage',
      '.expo',
      '.expo-shared',
      'android',
      'ios',
      'cli/',
      'expo-env.d.ts',
      'migration/*',
      'uniwind-types.d.ts',
      '.docs',
      '.vscode',
      '.agents',
      '.claude',
      '.clone',
      '.cursor',
      '.agents',
      '.examples',
      '.expo',
    ],
  },

  // Custom rules
  {
    rules: {
      'antfu/if-newline': 'off',
      'style/arrow-parens': ['error', 'always'],
      'max-params': ['error', 4],
      'react/display-name': 'off',
      'react/no-inline-styles': 'off',
      'react/destructuring-assignment': 'off',
      'react/no-array-index-key': 'off',
      'react/jsx-no-children-prop': 'off',
      'react/purity': 'off',
      'react/require-default-props': 'off',
      'react-refresh/only-export-components': 'warn', // Too strict for React Native
      'unicorn/filename-case': [
        'error',
        {
          case: 'kebabCase',
          checkDirectories: false,
          ignore: [
            '/android',
            '/ios',
            'README.md',
            'README-project.md',
            'FUNDING.yml',
            'ISSUE_TEMPLATE.md',
            'PULL_REQUEST_TEMPLATE.md',
          ],
        },
      ],
      'node/prefer-global/process': 'off', // process is commonly used in React Native configs
      'no-console': 'off', // Console is useful for debugging
      'no-cond-assign': 'off', // Allow assignment in conditions when intentional
      'regexp/no-super-linear-backtracking': 'off', // Relax regex performance rules
      'regexp/no-unused-capturing-group': 'off', // Allow unused capturing groups
      'unused-imports/no-unused-vars': [
        'warn',
        {
          varsIgnorePattern: '^_',
          argsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
        },
      ],
    },
  },

  // TypeScript-specific rules
  {
    files: ['**/*.{js,jsx,ts,tsx}'],
    rules: {
      'max-lines-per-function': ['error', 250],
    },
  },

  {
    files: ['**/*.ts', '**/*.tsx'],
    rules: {
      'ts/no-require-imports': 'off', // Sometimes needed for mocks
      'ts/no-use-before-define': 'off', // Allow forward references in React components
      'ts/consistent-type-definitions': 'off', // Prefer type over interface
      'ts/no-unused-vars': [
        'warn',
        {
          varsIgnorePattern: '^_',
          argsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
        },
      ],
      'react-hooks/refs': 'off', // Allow useRef without exhaustive-deps
      'no-restricted-imports': ['error', { paths: RESTRICTED_IMPORT_PATHS, patterns: [DESTRUCTIVE_DB_IMPORTS] }],
      'ts/consistent-type-imports': [
        'warn',
        {
          prefer: 'type-imports',
          fixStyle: 'inline-type-imports',
          disallowTypeAnnotations: true,
        },
      ],
    },
  },

  {
    files: ['src/lib/dev/**', 'src/lib/sqlite/**', 'src/test-utils/**'],
    rules: {
      'no-restricted-imports': ['error', { paths: RESTRICTED_IMPORT_PATHS }],
    },
  },

  {
    files: ['src/features/**/queries.ts'],
    rules: {
      'no-restricted-imports': ['error', { paths: [...RESTRICTED_IMPORT_PATHS, ...REACT_IN_QUERIES], patterns: [DESTRUCTIVE_DB_IMPORTS] }],
    },
  },

  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/lib/data/**', 'src/lib/dev/**', 'src/lib/hooks/use-refresh.ts', '**/*.test.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': ['error', ...DATA_LAYER_SYNTAX],
    },
  },

  {
    files: ['src/features/*/api.ts'],
    rules: {
      'no-restricted-syntax': ['error', ...DATA_LAYER_SYNTAX, {
        selector: 'Program > :not(ExportAllDeclaration, ExportNamedDeclaration[source])',
        message: 'api.ts is a re-export barrel; put logic in queries.ts or hooks.ts.',
      }],
    },
  },

  // Better TailwindCSS plugin
  {
    files: ['**/*.{js,jsx,ts,tsx}'],
    ...betterTailwindcss.configs.recommended,
    settings: {
      'better-tailwindcss': {
        entryPoint: path.resolve(__dirname, './src/global.css'),
        rootFontSize: 16,
      },
    },
    rules: {
      ...betterTailwindcss.configs.recommended.rules,
      'better-tailwindcss/no-unnecessary-whitespace': 'warn',
      'better-tailwindcss/no-unknown-classes': 'warn',
      'better-tailwindcss/enforce-consistent-line-wrapping': 'off', // Can be too strict for some cases
    },
  },

  // React Compiler plugin
  {
    plugins: {
      'react-compiler': reactCompiler,
    },
    rules: {
      'react-compiler/react-compiler': 'error',
    },
  },

  // i18n JSON validation
  {
    files: ['src/translations/*.json'],
    plugins: { 'i18n-json': i18nJsonPlugin },
    processor: {
      meta: { name: '.json' },
      ...i18nJsonPlugin.processors['.json'],
    },
    rules: {
      ...i18nJsonPlugin.configs.recommended.rules,
      'i18n-json/valid-message-syntax': [
        2,
        {
          syntax: path.resolve(__dirname, './scripts/i18next-syntax-validation.js'),
        },
      ],
      'i18n-json/valid-json': 2,
      'i18n-json/sorted-keys': [2, { order: 'asc', indentSpaces: 2 }],
      'i18n-json/identical-keys': [2, { filePath: path.resolve(__dirname, './src/translations/en.json') }],
      // Disable conflicting rules for i18n JSON files
      'style/semi': 'off',
      'style/comma-dangle': 'off',
      'style/quotes': 'off',
      'unused-imports/no-unused-vars': 'off',
    },
  },

  // Fenced code blocks in Markdown are illustrative snippets, not real modules:
  // they omit surrounding scope and are intentionally incomplete.
  {
    files: ['**/*.md/**'],
    rules: {
      'import/first': 'off',
      'import/newline-after-import': 'off',
      'react/rules-of-hooks': 'off',
      'style/semi': 'off',
      'ts/no-unused-vars': 'off',
      'unicorn/filename-case': 'off',
      'unused-imports/no-unused-vars': 'off',
    },
  },

  // Testing Library rules
  {
    files: ['**/__tests__/**/*.[jt]s?(x)', '**/?(*.)+(spec|test).[jt]s?(x)'],
    plugins: { 'testing-library': testingLibrary },
    rules: {
      ...testingLibrary.configs.react.rules,
    },
  },
);
