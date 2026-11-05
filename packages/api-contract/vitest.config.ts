import { nodeConfig } from '@ecopark-hub/vitest-config/node';
import { mergeConfig } from 'vitest/config';

export default mergeConfig(nodeConfig, {
  test: {
    include: ['src/**/*.test.ts'],
  },
});
