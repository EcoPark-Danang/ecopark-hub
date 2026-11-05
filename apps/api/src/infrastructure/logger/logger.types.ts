export type LoggerEnvironment = 'development' | 'test' | 'production';

export type LoggerLevel =
  'fatal' | 'error' | 'warn' | 'info' | 'debug' | 'trace';

export type LoggerConfig = {
  environment: LoggerEnvironment;
  level: LoggerLevel;
  pretty: boolean;
  serviceName: string;
  serviceVersion: string;
};

export type LoggerEnvironmentInput = {
  NODE_ENV?: string | undefined;
  LOGGER_LEVEL?: string | undefined;
  LOGGER_PRETTY?: string | undefined;
  LOGGER_SERVICE_NAME?: string | undefined;
  LOGGER_SERVICE_VERSION?: string | undefined;
};

export type ApplicationLogger = {
  log(message: unknown, context?: string): void;
  error(message: unknown, trace?: string, context?: string): void;
  warn(message: unknown, context?: string): void;
  debug(message: unknown, context?: string): void;
  verbose(message: unknown, context?: string): void;
  fatal(message: unknown, context?: string): void;
};
