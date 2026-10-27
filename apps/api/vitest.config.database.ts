import { mergeConfig } from 'vitest/config';

import { nodeConfig } from '@ecopark-hub/vitest-config/node';

export default mergeConfig(nodeConfig, {
  test: {
    include: ['test/database.integration.ts'],
  },
});
