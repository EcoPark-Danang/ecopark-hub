import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('health')
@Controller('health')
export class HealthController {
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
}
