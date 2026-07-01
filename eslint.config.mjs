import boundariesPlugin from 'eslint-plugin-boundaries';
import tsParser from '@typescript-eslint/parser';

export default [
  {
    files: ['src/**/*.{js,jsx,ts,tsx}'],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
        ecmaFeatures: {
          jsx: true,
        },
      },
    },
    plugins: {
      boundaries: boundariesPlugin,
    },
    settings: {
      'import/resolver': {
        node: {
          extensions: ['.js', '.jsx', '.ts', '.tsx'],
        },
      },
      'boundaries/include': ['src/**/*'],
      'boundaries/elements': [
        {
          type: 'app',
          pattern: 'src/app/**',
        },
        {
          type: 'pages',
          pattern: 'src/pages/**',
        },
        {
          type: 'widgets',
          pattern: 'src/widgets/**',
        },
        {
          type: 'features',
          pattern: 'src/features/**',
        },
        {
          type: 'entities',
          pattern: 'src/entities/**',
        },
        {
          type: 'shared',
          pattern: 'src/shared/**',
        },
      ],
    },
    rules: {
      // FSD Layer Hierarchy Rules
      // Lower layers cannot import from higher layers
      'boundaries/element-types': [
        'error',
        {
          default: 'disallow',
          rules: [
            // App can import from all layers
            {
              from: ['app'],
              allow: ['pages', 'widgets', 'features', 'entities', 'shared'],
            },
            // Pages can import from widgets, features, entities, shared
            {
              from: ['pages'],
              allow: ['widgets', 'features', 'entities', 'shared'],
            },
            // Widgets can import from features, entities, shared
            {
              from: ['widgets'],
              allow: ['features', 'entities', 'shared'],
            },
            // Features can only import from entities and shared
            {
              from: ['features'],
              allow: ['entities', 'shared'],
            },
            // Entities can only import from shared
            {
              from: ['entities'],
              allow: ['shared'],
            },
            // Shared can only import from itself
            {
              from: ['shared'],
              allow: ['shared'],
            },
          ],
        },
      ],
    },
  },
];
