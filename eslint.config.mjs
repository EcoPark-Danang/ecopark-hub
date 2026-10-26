import { config as baseConfig } from '@ecopark-hub/eslint-config/base';

/** Root ESLint config used by lint-staged and any repo-wide `eslint` invocation. */
export default [
  ...baseConfig,
  {
    files: ['packages/prettier-config/*.js'],
    rules: {
      '@typescript-eslint/no-require-imports': 'off',
    },
  },
];
