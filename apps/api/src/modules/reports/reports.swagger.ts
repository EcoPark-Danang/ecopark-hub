import { ApiProperty } from '@nestjs/swagger';

import {
  REPORT_STATUS_VALUES,
  REPORT_STEP_KEYS,
  type ReportStatus,
  type ReportStepKey,
} from '@ecopark-hub/api-contract';

export class CreateReportDraftRequestDto {
  @ApiProperty({
    example: 101,
    minimum: 1,
    maximum: 2_147_483_647,
  })
  businessId!: number;

  @ApiProperty({
    example: 202,
    minimum: 1,
    maximum: 2_147_483_647,
  })
  periodId!: number;
}

export class ReportSummaryDataDto {
  @ApiProperty({ example: 101 })
  id!: number;

  @ApiProperty({ enum: [...REPORT_STATUS_VALUES], example: 'draft' })
  status!: ReportStatus;

  @ApiProperty({ example: 1 })
  version!: number;

  @ApiProperty({
    enum: [...REPORT_STEP_KEYS],
    nullable: true,
    example: 'general-production',
  })
  currentStep!: ReportStepKey | null;

  @ApiProperty({
    isArray: true,
    enum: [...REPORT_STEP_KEYS],
    example: [],
  })
  completedSteps!: ReportStepKey[];
}

export class ReportDraftResponseDto {
  @ApiProperty({ type: ReportSummaryDataDto })
  data!: ReportSummaryDataDto;
}
