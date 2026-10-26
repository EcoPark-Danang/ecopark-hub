import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    env: {
      DATABASE_URL:
        'postgresql://postgres:postgres@localhost:5432/ecopark_hub_test?schema=public',
    },
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
  },
});
