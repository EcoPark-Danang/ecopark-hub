import { Global, Module } from '@nestjs/common';
import type { DynamicModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';

import { LoggerModule as PinoLoggerModule } from 'nestjs-pino';

import { ApplicationLogger } from './application.logger.js';
import { createLoggerConfig, createPinoHttpOptions } from './logger.config.js';
import { LoggerContextStore } from './logger.context.js';

@Global()
@Module({
  providers: [LoggerContextStore],
  exports: [LoggerContextStore],
})
class LoggerContextModule {}

@Global()
@Module({})
export class LoggerModule {
  static forRoot(): DynamicModule {
    return {
      module: LoggerModule,
      imports: [
        LoggerContextModule,
        PinoLoggerModule.forRootAsync({
          imports: [ConfigModule, LoggerContextModule],
          inject: [ConfigService, LoggerContextStore],
          useFactory: (
            configService: ConfigService,
            contextStore: LoggerContextStore,
          ) => ({
            pinoHttp: createPinoHttpOptions(
              createLoggerConfig({
                NODE_ENV: configService.get<string>('NODE_ENV'),
                LOGGER_LEVEL: configService.get<string>('LOGGER_LEVEL'),
                LOGGER_PRETTY: configService.get<string>('LOGGER_PRETTY'),
                LOGGER_SERVICE_NAME: configService.get<string>(
                  'LOGGER_SERVICE_NAME',
                ),
                LOGGER_SERVICE_VERSION: configService.get<string>(
                  'LOGGER_SERVICE_VERSION',
                ),
              }),
              contextStore,
            ),
          }),
        }),
      ],
      providers: [ApplicationLogger],
      exports: [PinoLoggerModule, LoggerContextModule, ApplicationLogger],
      global: true,
    };
  }
}
