import { baseConfig } from './base.js';
import react from '@vitejs/plugin-react';
import { mergeConfig } from 'vitest/config';

const URL = 'http://localhost:3001';

/** Vitest preset for Next.js and React web applications. */
export const webConfig = mergeConfig(baseConfig, {
  plugins: [react()],
  test: {
    environment: 'jsdom',
    environmentOptions: {
      jsdom: {
        url: URL,
      },
    },
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    restoreMocks: true,
  },
});

export default webConfig;
