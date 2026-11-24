import { mergeConfig } from 'vitest/config';

import { nodeConfig } from '@ecopark-hub/vitest-config/node';

export default mergeConfig(nodeConfig, {
  test: {
    env: {
      DATABASE_URL:
        'postgresql://postgres:postgres@localhost:5432/ecopark_hub_test?schema=public',
    },
    include: ['test/reports-submit.e2e-spec.ts'],
  },
});
