import { fileURLToPath } from 'node:url';
import { mergeConfig } from 'vitest/config';

import { webConfig } from '@ecopark-hub/vitest-config/web';

export default mergeConfig(webConfig, {
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      'server-only': fileURLToPath(
        new URL('./src/test/server-only.ts', import.meta.url),
      ),
    },
  },
  test: {
    setupFiles: ['./vitest.setup.ts'],
    maxWorkers: 4,
    testTimeout: 15_000,
  },
});
