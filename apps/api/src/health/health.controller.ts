import { PrismaService } from '../prisma/prisma.service.js';
import {
  Controller,
  Get,
  Inject,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: 'Check API liveness' })
  @ApiOkResponse({
    description: 'The API process is alive.',
    schema: {
      example: { status: 'ok' },
      properties: { status: { example: 'ok', type: 'string' } },
      type: 'object',
    },
  })
  getHealth(): { status: 'ok' } {
    return { status: 'ok' };
  }

  @Get('ready')
  @ApiOperation({ summary: 'Check API readiness, including database access' })
  @ApiOkResponse({
    description: 'The API can reach the database.',
    schema: {
      example: { status: 'ok', database: 'up' },
      properties: {
        status: { example: 'ok', type: 'string' },
        database: { example: 'up', type: 'string' },
      },
      type: 'object',
    },
  })
  @ApiServiceUnavailableResponse({
    description: 'The API cannot reach the database.',
    schema: {
      example: { status: 'error', database: 'down' },
      properties: {
        status: { example: 'error', type: 'string' },
        database: { example: 'down', type: 'string' },
      },
      type: 'object',
    },
  })
  async getReadiness(): Promise<{ status: 'ok'; database: 'up' }> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { status: 'ok', database: 'up' };
    } catch {
      throw new ServiceUnavailableException({
        status: 'error',
        database: 'down',
      });
    }
  }
}
