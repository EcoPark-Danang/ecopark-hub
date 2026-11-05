import { describe, expect, it } from 'vitest';

import { LoggerModule } from './logger.module.js';

describe('LoggerModule', () => {
  it('registers as a dynamic root module', () => {
    const dynamicModule = LoggerModule.forRoot();

    expect(dynamicModule.module).toBe(LoggerModule);
    expect(dynamicModule.global).toBe(true);
  });
});
