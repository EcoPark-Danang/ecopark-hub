import { mergeConfig } from 'vitest/config';

import { nodeConfig } from '@ecopark-hub/vitest-config/node';

export default mergeConfig(nodeConfig, {
  test: {
    include: ['test/reports-review.e2e-spec.ts'],
  },
});
