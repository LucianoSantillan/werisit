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
  {
    // Pre-existing shared -> features/entities boundary violations (itemsStore/spacesStore
    // circular dependency with firestore-sync). Carved out until the follow-up store/layer
    // refactor; do not add new files here.
    files: [
      'src/shared/hooks/useBreadcrumbNavigation.ts',
      'src/shared/hooks/useItemActions.ts',
      'src/shared/hooks/useItemFiltersAndOrdering.ts',
      'src/shared/hooks/useSpaceActions.ts',
      'src/shared/hooks/useSpaceForm.ts',
      'src/shared/hooks/useSpacesItemsFilter.ts',
      'src/shared/lib/__tests__/location-helpers.test.ts',
      'src/shared/lib/location-helpers.ts',
      'src/shared/utils/__tests__/breadcrumbHelpers.test.ts',
      'src/shared/utils/breadcrumbHelpers.ts',
    ],
    rules: {
      'boundaries/element-types': 'off',
    },
  },
  {
    // Intentional, scoped exception: `itemsStore.ts` (entities/item) calls into
    // `features/notifications` to schedule/cancel expo-notifications side effects
    // tied to item expiration. Inverting control (store emits an event, a
    // features-layer wrapper subscribes and calls notifications) was considered
    // and rejected — it would change real call-site behavior, which is out of
    // scope for this pure relocation refactor. This is the one irreducible
    // entities -> features edge accepted for this change; do not add new files.
    files: ['src/entities/item/itemsStore.ts'],
    rules: {
      'boundaries/element-types': 'off',
    },
  },
];
