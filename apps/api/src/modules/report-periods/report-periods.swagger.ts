import { ApiProperty } from '@nestjs/swagger';

import {
  REPORT_CYCLE_TYPES,
  REPORT_PERIOD_STATUS_VALUES,
} from '@ecopark-hub/api-contract';

class ReportPeriodArchivedByDto {
  @ApiProperty({ example: 5 })
  id!: number;

  @ApiProperty({ example: 'Admin A' })
  fullName!: string;
}

class ReportPeriodPermissionsDto {
  @ApiProperty() canEditSchedule!: boolean;
  @ApiProperty() canDelete!: boolean;
  @ApiProperty() canArchive!: boolean;
  @ApiProperty() canUnarchive!: boolean;
}

export class ReportPeriodResponseDto {
  @ApiProperty({ example: 12 }) id!: number;
  @ApiProperty({ example: 'Năm 2026 - Quý 1' }) name!: string;
  @ApiProperty({ enum: REPORT_CYCLE_TYPES }) cycleType!: string;
  @ApiProperty({ example: '2026-01-01' }) startDate!: string;
  @ApiProperty({ example: '2026-03-31' }) endDate!: string;
  @ApiProperty({
    type: String,
    nullable: true,
    example: '2026-03-31T16:59:59.999Z',
  })
  submissionDeadline!: string | null;
  @ApiProperty({ enum: REPORT_PERIOD_STATUS_VALUES }) status!: string;
  @ApiProperty({ type: String, nullable: true }) archivedAt!: string | null;
  @ApiProperty({ type: ReportPeriodArchivedByDto, nullable: true })
  archivedBy!: ReportPeriodArchivedByDto | null;
  @ApiProperty({ example: 18 }) reportCount!: number;
  @ApiProperty({ type: ReportPeriodPermissionsDto })
  permissions!: ReportPeriodPermissionsDto;
  @ApiProperty() createdAt!: string;
  @ApiProperty() updatedAt!: string;
}

export class ReportPeriodStatsResponseDto {
  @ApiProperty() open!: number;
  @ApiProperty() upcoming!: number;
  @ApiProperty() closed!: number;
  @ApiProperty() configurationRequired!: number;
  @ApiProperty() archived!: number;
  @ApiProperty() closedThisYear!: number;
}
