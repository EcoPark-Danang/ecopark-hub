import { defineConfig } from 'vitest/config';

/** Test defaults shared by every workspace package. */
export const baseConfig = defineConfig({
  test: {
    globals: true,
  },
});

export default baseConfig;
