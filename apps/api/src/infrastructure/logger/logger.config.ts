import type { Request, Response } from 'express';
import type { Options } from 'pino-http';

import { getRequestId } from './logger.context.js';
import type { LoggerContextStore } from './logger.context.js';
import {
  getLoggerRedactionPaths,
  redactRequestUrl,
} from './logger.redaction.js';
import type {
  LoggerConfig,
  LoggerEnvironment,
  LoggerEnvironmentInput,
  LoggerLevel,
} from './logger.types.js';

const DEFAULT_SERVICE_NAME = 'ecopark-hub-api';
const DEFAULT_SERVICE_VERSION = 'development';
const DEFAULT_LEVEL: LoggerLevel = 'info';
const LOGGER_LEVELS: readonly LoggerLevel[] = [
  'fatal',
  'error',
  'warn',
  'info',
  'debug',
  'trace',
];

export function createLoggerConfig(
  input: LoggerEnvironmentInput = process.env,
): LoggerConfig {
  const environment = normalizeEnvironment(input.NODE_ENV);
  const level = normalizeLevel(input.LOGGER_LEVEL);

  return {
    environment,
    level,
    pretty:
      environment === 'development' && parseBoolean(input.LOGGER_PRETTY, true),
    serviceName: input.LOGGER_SERVICE_NAME?.trim() || DEFAULT_SERVICE_NAME,
    serviceVersion:
      input.LOGGER_SERVICE_VERSION?.trim() || DEFAULT_SERVICE_VERSION,
  };
}

export function createPinoHttpOptions(
  config: LoggerConfig,
  contextStore: LoggerContextStore,
): Options<Request, Response> {
  const options: Options<Request, Response> = {
    name: config.serviceName,
    level: config.level,
    autoLogging: true,
    redact: getLoggerRedactionPaths(),
    genReqId: (request) =>
      getRequestId(request.headers['x-request-id'] ?? request.id),
    customLogLevel: (_request, response, error) => {
      if (error || response.statusCode >= 500) return 'error';
      if (response.statusCode >= 400) return 'warn';
      return 'info';
    },
    customSuccessMessage: (_request, response) =>
      response.statusCode >= 400
        ? 'api.request.failed'
        : 'api.request.completed',
    customErrorMessage: () => 'api.request.failed',
    customSuccessObject: (request, response, value) =>
      getRequestLogFields(
        request,
        response,
        value.responseTime,
        contextStore,
        config,
      ),
    customErrorObject: (request, response, error, value) => ({
      ...getRequestLogFields(
        request,
        response,
        value.responseTime,
        contextStore,
        config,
      ),
      error,
    }),
    customAttributeKeys: {
      req: 'request',
      res: 'response',
      err: 'error',
      reqId: 'requestId',
      responseTime: 'durationMs',
    },
    serializers: {
      req: (request) => ({
        method: request.method,
        url: redactRequestUrl(request.url),
        route: request.route?.path ?? request.path,
      }),
      res: (response) => ({ statusCode: response.statusCode }),
    },
  };

  if (config.pretty) {
    options.transport = {
      target: 'pino-pretty',
      options: {
        colorize: true,
        singleLine: true,
        translateTime: 'HH:MM:ss.l',
        messageFormat: '{msg}',
      },
    };
  }

  return options;
}

function getRequestLogFields(
  request: Request,
  response: Response,
  durationMs: unknown,
  contextStore: LoggerContextStore,
  config: LoggerConfig,
): Record<string, unknown> {
  const context = contextStore.get();
  const user = (request as Request & { user?: unknown }).user as
    { id?: unknown; role?: unknown; businessId?: unknown } | undefined;

  return {
    ...(context ?? {}),
    method: request.method,
    route: request.route?.path ?? request.path,
    statusCode: response.statusCode,
    durationMs,
    ...(typeof user?.id === 'number' ? { actorId: user.id } : {}),
    ...(typeof user?.role === 'string' ? { role: user.role } : {}),
    ...(typeof user?.businessId === 'number'
      ? { businessId: user.businessId }
      : {}),
    service: config.serviceName,
    environment: config.environment,
    serviceVersion: config.serviceVersion,
  };
}

function normalizeEnvironment(value: string | undefined): LoggerEnvironment {
  if (value === 'test' || value === 'production') return value;
  return 'development';
}

function normalizeLevel(value: string | undefined): LoggerLevel {
  return LOGGER_LEVELS.includes(value as LoggerLevel)
    ? (value as LoggerLevel)
    : DEFAULT_LEVEL;
}

function parseBoolean(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined) return fallback;
  return value.toLowerCase() === 'true';
}
