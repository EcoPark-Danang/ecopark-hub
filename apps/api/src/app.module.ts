import { environmentSchema } from './config/environment.schema.js';
import { HealthModule } from './health/health.module.js';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: environmentSchema,
    }),
    HealthModule,
  ],
})
export class AppModule {}
