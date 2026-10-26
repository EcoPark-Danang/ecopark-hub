import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { environmentSchema } from '@config/environment.schema.js';
import { PrismaModule } from '@infrastructure/prisma/prisma.module.js';
import { HealthModule } from '@modules/health/index.js';
import { SharedModule } from '@shared/shared.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: environmentSchema,
    }),
    SharedModule,
    PrismaModule,
    HealthModule,
  ],
})
export class AppModule {}
