import { describe, expect, it } from 'vitest';

import { createLoggerConfig, createPinoHttpOptions } from './logger.config.js';
import { LoggerContextStore } from './logger.context.js';

describe('createLoggerConfig', () => {
  it('selects pretty colored output for development', () => {
    expect(
      createLoggerConfig({
        NODE_ENV: 'development',
        LOGGER_LEVEL: 'debug',
        LOGGER_PRETTY: undefined,
        LOGGER_SERVICE_NAME: 'ecopark-hub-api',
        LOGGER_SERVICE_VERSION: 'development',
      }),
    ).toMatchObject({
      environment: 'development',
      level: 'debug',
      pretty: true,
      serviceName: 'ecopark-hub-api',
      serviceVersion: 'development',
    });
  });

  it('forces machine-readable output outside development', () => {
    expect(
      createLoggerConfig({
        NODE_ENV: 'production',
        LOGGER_LEVEL: undefined,
        LOGGER_PRETTY: 'true',
        LOGGER_SERVICE_NAME: undefined,
        LOGGER_SERVICE_VERSION: undefined,
      }),
    ).toMatchObject({
      environment: 'production',
      level: 'info',
      pretty: false,
      serviceName: 'ecopark-hub-api',
      serviceVersion: 'development',
    });
  });

  it('uses JSON without colors in test', () => {
    expect(
      createLoggerConfig({
        NODE_ENV: 'test',
        LOGGER_LEVEL: undefined,
        LOGGER_PRETTY: 'true',
        LOGGER_SERVICE_NAME: undefined,
        LOGGER_SERVICE_VERSION: undefined,
      }).pretty,
    ).toBe(false);
  });

  it('builds one structured request logger with environment-specific transport', () => {
    const config = createLoggerConfig({ NODE_ENV: 'development' });
    const options = createPinoHttpOptions(config, new LoggerContextStore());

    expect(options.autoLogging).toBe(true);
    expect(
      options.customSuccessMessage?.(
        {} as never,
        { statusCode: 200 } as never,
        4,
      ),
    ).toBe('api.request.completed');
    expect(
      options.customSuccessMessage?.(
        {} as never,
        { statusCode: 404 } as never,
        4,
      ),
    ).toBe('api.request.failed');
    expect(
      options.customLogLevel?.({} as never, { statusCode: 500 } as never),
    ).toBe('error');
    expect(options.transport).toMatchObject({ target: 'pino-pretty' });
    expect(options.redact).toEqual(
      expect.arrayContaining(['req.headers.authorization']),
    );
  });

  it('does not configure a pretty transport outside development', () => {
    const config = createLoggerConfig({ NODE_ENV: 'production' });

    expect(
      createPinoHttpOptions(config, new LoggerContextStore()).transport,
    ).toBe(undefined);
  });

  it('serializes only safe request metadata', () => {
    const options = createPinoHttpOptions(
      createLoggerConfig({ NODE_ENV: 'test' }),
      new LoggerContextStore(),
    );
    const request = {
      method: 'GET',
      url: '/api/health?token=secret',
      path: '/api/health',
      route: { path: '/health' },
      headers: { authorization: 'Bearer secret' },
    } as never;

    expect(options.serializers?.req?.(request)).toEqual({
      method: 'GET',
      url: '/api/health?token=%5BREDACTED%5D',
      route: '/health',
    });
    expect(
      options.customSuccessObject?.(request, { statusCode: 200 } as never, {
        responseTime: 4,
      }),
    ).toMatchObject({
      method: 'GET',
      route: '/health',
      statusCode: 200,
      durationMs: 4,
    });
  });
});
