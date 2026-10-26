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

import { PrismaService } from '@infrastructure/prisma/prisma.service.js';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: 'Check API liveness' })
  @ApiOkResponse({
    description: 'The API process is alive.',
    schema: {
      example: { data: { status: 'ok' } },
      properties: {
        data: {
          type: 'object',
          properties: {
            status: { type: 'string', example: 'ok' },
          },
          required: ['status'],
        },
        meta: { type: 'object' },
      },
      required: ['data'],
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
      example: { data: { status: 'ok', database: 'up' } },
      properties: {
        data: {
          type: 'object',
          properties: {
            status: { type: 'string', example: 'ok' },
            database: { type: 'string', example: 'up' },
          },
          required: ['status', 'database'],
        },
        meta: { type: 'object' },
      },
      required: ['data'],
      type: 'object',
    },
  })
  @ApiServiceUnavailableResponse({
    description: 'The API cannot reach the database.',
    schema: {
      example: {
        error: {
          code: 'SERVICE_UNAVAILABLE',
          message: 'Database is unavailable',
          details: { database: 'down' },
        },
      },
      properties: {
        error: {
          type: 'object',
          properties: {
            code: { type: 'string', example: 'SERVICE_UNAVAILABLE' },
            message: { type: 'string', example: 'Database is unavailable' },
            details: {
              type: 'object',
              properties: {
                database: { type: 'string', example: 'down' },
              },
            },
          },
          required: ['code', 'message'],
        },
      },
      required: ['error'],
      type: 'object',
    },
  })
  async getReadiness(): Promise<{ status: 'ok'; database: 'up' }> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { status: 'ok', database: 'up' };
    } catch {
      throw new ServiceUnavailableException({
        message: 'Database is unavailable',
        details: { database: 'down' },
      });
    }
  }
}
