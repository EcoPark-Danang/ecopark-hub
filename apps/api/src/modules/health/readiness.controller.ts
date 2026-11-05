import {
  Controller,
  Get,
  Inject,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';

import { ApplicationLogger } from '@infrastructure/logger/application.logger.js';
import { PrismaService } from '@infrastructure/prisma/prisma.service.js';

@ApiTags('health')
@Controller('health')
export class ReadinessController {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Optional()
    @Inject(ApplicationLogger)
    private readonly logger?: Pick<ApplicationLogger, 'error'>,
  ) {}

  @Get('ready')
  @ApiOperation({ summary: 'Check API readiness, including database access' })
  @ApiServiceUnavailableResponse({
    description: 'The API cannot reach the database.',
  })
  async getReadiness(): Promise<{ status: 'ok'; database: 'up' }> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { status: 'ok', database: 'up' };
    } catch {
      this.logger?.error(
        { event: 'dependency.database.failed', dependency: 'postgresql' },
        'Database readiness failed',
      );
      throw new ServiceUnavailableException({
        message: 'Database is unavailable',
        details: { database: 'down' },
      });
    }
  }
}
