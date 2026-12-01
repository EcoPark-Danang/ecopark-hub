import { mergeConfig } from 'vitest/config';

import { nodeConfig } from '@ecopark-hub/vitest-config/node';

export default mergeConfig(nodeConfig, {
  test: {
    include: ['test/**/*.spec.ts'],
    exclude: ['test/**/*.e2e-spec.ts'],
  },
});
