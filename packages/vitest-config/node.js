import { baseConfig } from './base.js';
import { mergeConfig } from 'vitest/config';

/**
 * Vitest preset for Node.js runtimes such as the NestJS API.
 *
 * `resolve.tsconfigPaths` resolves the aliases declared in tsconfig.json,
 * including the ones added by `nest g library`. Requires Vite 8.
 */
export const nodeConfig = mergeConfig(baseConfig, {
  resolve: { tsconfigPaths: true },
  test: {
    environment: 'node',
    root: './',
  },
});

export default nodeConfig;
