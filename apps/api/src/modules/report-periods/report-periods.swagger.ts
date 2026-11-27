import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
  RECURRING_REPORT_CYCLE_TYPES,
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

export class ReportCycleTypeOptionResponseDto {
  @ApiProperty({ example: 4 }) id!: number;
  @ApiProperty({ enum: REPORT_CYCLE_TYPES }) code!: string;
  @ApiProperty({ example: '6 tháng/lần' }) name!: string;
  @ApiProperty({ type: Number, nullable: true, example: 6 })
  monthCount!: number | null;
}

export class ReportPeriodStatsResponseDto {
  @ApiProperty() open!: number;
  @ApiProperty() upcoming!: number;
  @ApiProperty() closed!: number;
  @ApiProperty() configurationRequired!: number;
  @ApiProperty() archived!: number;
  @ApiProperty() closedThisYear!: number;
}

export class CreateReportPeriodRequestDto {
  @ApiProperty({ example: 'Năm 2026 - Quý 1', minLength: 3, maxLength: 100 })
  name!: string;
  @ApiProperty({ enum: REPORT_CYCLE_TYPES }) cycleType!: string;
  @ApiProperty({ format: 'date', example: '2026-01-01' }) startDate!: string;
  @ApiProperty({
    format: 'date',
    example: '2026-03-31',
    description: 'Must not be before startDate.',
  })
  endDate!: string;
  @ApiPropertyOptional({
    format: 'date',
    example: '2026-04-15',
    description:
      'Last submission day in Asia/Ho_Chi_Minh; defaults to endDate and must not be before it.',
  })
  submissionDeadlineDate?: string;
}

export class UpdateReportPeriodRequestDto {
  @ApiPropertyOptional({
    example: 'Năm 2026 - Quý 1',
    minLength: 3,
    maxLength: 100,
  })
  name?: string;
  @ApiPropertyOptional({
    format: 'date',
    description: 'Requires a period without reports.',
  })
  startDate?: string;
  @ApiPropertyOptional({
    format: 'date',
    description:
      'Requires a period without reports. A deadline equal to the old default moves with it.',
  })
  endDate?: string;
  @ApiPropertyOptional({ format: 'date' }) submissionDeadlineDate?: string;
}

export class ArchiveReportPeriodRequestDto {
  @ApiPropertyOptional({ maxLength: 500, example: 'Kỳ tạo nhầm' })
  reason?: string;
}

export class GenerateReportPeriodsRequestDto {
  @ApiProperty({ example: 2027, minimum: 2000, maximum: 2100 })
  year!: number;
  @ApiProperty({
    enum: RECURRING_REPORT_CYCLE_TYPES,
    isArray: true,
    minItems: 1,
    maxItems: RECURRING_REPORT_CYCLE_TYPES.length,
    uniqueItems: true,
    example: ['quarterly'],
  })
  cycleTypes!: string[];
  @ApiPropertyOptional({
    default: true,
    description:
      'Skip planned periods that conflict with existing ones; false fails the whole request with PERIOD_OVERLAP.',
  })
  skipExisting?: boolean;
  @ApiPropertyOptional({
    default: false,
    description: 'Return the plan without writing.',
  })
  dryRun?: boolean;
}

export class PlannedReportPeriodDto {
  @ApiProperty({ example: 'Năm 2027 - Quý 1' }) name!: string;
  @ApiProperty({ enum: RECURRING_REPORT_CYCLE_TYPES }) cycleType!: string;
  @ApiProperty({ example: '2027-01-01' }) startDate!: string;
  @ApiProperty({ example: '2027-03-31' }) endDate!: string;
  @ApiProperty({ example: '2027-03-31T16:59:59.999Z' })
  submissionDeadline!: string;
  @ApiProperty({ enum: ['create', 'skip_existing'] }) outcome!: string;
  @ApiProperty({
    enum: ['date_range', 'start_date', 'name'],
    nullable: true,
    type: String,
  })
  skipReason!: string | null;
  @ApiProperty({ type: Number, nullable: true }) conflictWithId!: number | null;
}

export class GenerateReportPeriodsResponseDto {
  @ApiProperty({ type: ReportPeriodResponseDto, isArray: true })
  created!: ReportPeriodResponseDto[];
  @ApiProperty({ type: PlannedReportPeriodDto, isArray: true })
  planned!: PlannedReportPeriodDto[];
}
