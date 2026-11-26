import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
  REPORT_REVIEW_DECISION_VALUES,
  REPORT_STATUS_VALUES,
  REPORT_STEP_KEYS,
  REPORT_STEP_STATUS_VALUES,
  type ReportDetail,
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

export class ReportSubmitRequestDto {
  @ApiProperty({ example: true })
  confirmation!: true;
}

export class ReportReopenRequestDto {
  @ApiProperty({
    example: 'Corrected official production figures.',
    minLength: 1,
    maxLength: 1000,
  })
  reason!: string;
}

export class ReportReviewRequestDto {
  @ApiProperty({
    enum: [...REPORT_REVIEW_DECISION_VALUES],
    example: 'approved',
  })
  decision!: (typeof REPORT_REVIEW_DECISION_VALUES)[number];

  @ApiPropertyOptional({
    example: 'Production figures verified.',
    maxLength: 1000,
    description: 'Required when decision is rejected.',
  })
  comment?: string;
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

export class ReportDetailDataDto extends ReportSummaryDataDto {
  @ApiProperty({ example: 101 })
  businessId!: number;

  @ApiProperty({ example: 202 })
  periodId!: number;

  @ApiProperty({
    type: 'object',
    required: [...REPORT_STEP_KEYS],
    properties: Object.fromEntries(
      REPORT_STEP_KEYS.map((key) => [
        key,
        {
          type: 'object',
          required: ['status', 'completedAt', 'completedById'],
          properties: {
            status: { type: 'string', enum: [...REPORT_STEP_STATUS_VALUES] },
            completedAt: {
              type: 'string',
              format: 'date-time',
              nullable: true,
            },
            completedById: { type: 'integer', nullable: true },
          },
        },
      ]),
    ),
  })
  progress!: ReportDetail['progress'];

  @ApiProperty({
    type: 'object',
    nullable: true,
    required: ['name', 'taxCode', 'address'],
    properties: {
      name: { type: 'string' },
      taxCode: { type: 'string' },
      address: { type: 'string', nullable: true },
    },
  })
  businessSnapshot!: ReportDetail['businessSnapshot'];

  @ApiProperty({
    type: 'object',
    nullable: true,
    required: ['name', 'startDate', 'endDate'],
    properties: {
      name: { type: 'string' },
      startDate: { type: 'string', format: 'date' },
      endDate: { type: 'string', format: 'date' },
    },
  })
  periodSnapshot!: ReportDetail['periodSnapshot'];

  @ApiProperty({
    type: 'object',
    required: [...REPORT_STEP_KEYS],
    properties: Object.fromEntries(
      REPORT_STEP_KEYS.map((key) => [
        key,
        { type: 'object', nullable: true, additionalProperties: true },
      ]),
    ),
  })
  sections!: ReportDetail['sections'];

  @ApiProperty({ format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ format: 'date-time' })
  updatedAt!: string;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  submittedAt!: string | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  reviewedAt!: string | null;

  @ApiProperty({ type: Number, nullable: true })
  reviewedById!: number | null;

  @ApiProperty({ type: String, nullable: true, maxLength: 1000 })
  reviewNote!: string | null;
}

export class ReportDetailMetaDto {
  @ApiProperty({ isArray: true, enum: [...REPORT_STEP_KEYS] })
  discardedDrafts!: ReportStepKey[];
}

export class ReportDetailResponseDto {
  @ApiProperty({ type: ReportDetailDataDto })
  data!: ReportDetailDataDto;

  @ApiProperty({ type: ReportDetailMetaDto, required: false })
  meta?: ReportDetailMetaDto;
}

export class ReportReviewQueuePersonDto {
  @ApiProperty({ example: 62 })
  id!: number;

  @ApiProperty({ example: 'Trần Minh Quân' })
  fullName!: string;
}

export class ReportReviewQueueBusinessDto {
  @ApiProperty({ example: 14 })
  id!: number;

  @ApiProperty({ example: 'Công ty TNHH Bao bì Thuận Phát' })
  name!: string;
}

export class ReportReviewQueuePeriodDto {
  @ApiProperty({ example: 5 })
  id!: number;

  @ApiProperty({ example: 'Quý IV/2026' })
  name!: string;
}

export class ReportReviewQueueItemDto {
  @ApiProperty({ example: 12 })
  id!: number;

  @ApiProperty({ type: ReportReviewQueueBusinessDto })
  business!: ReportReviewQueueBusinessDto;

  @ApiProperty({ type: ReportReviewQueuePeriodDto })
  period!: ReportReviewQueuePeriodDto;

  @ApiProperty({ type: ReportReviewQueuePersonDto, nullable: true })
  createdBy!: ReportReviewQueuePersonDto | null;

  @ApiProperty({ type: ReportReviewQueuePersonDto })
  submittedBy!: ReportReviewQueuePersonDto;

  @ApiProperty({ format: 'date-time' })
  submittedAt!: string;

  @ApiProperty({ enum: ['under_review'], example: 'under_review' })
  status!: 'under_review';

  @ApiProperty({ example: 7 })
  version!: number;
}

export class ReportReviewQueueListDataDto {
  @ApiProperty({ type: ReportReviewQueueItemDto, isArray: true })
  items!: ReportReviewQueueItemDto[];
}

export class ReportReviewQueuePaginationDto {
  @ApiProperty({ example: 'offset', enum: ['offset'] })
  type!: 'offset';

  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 20 })
  limit!: number;

  @ApiProperty({ example: 8 })
  total!: number;

  @ApiProperty({ example: 1 })
  totalPages!: number;
}

export class ReportReviewQueueMetaDto {
  @ApiProperty({ type: ReportReviewQueuePaginationDto })
  pagination!: ReportReviewQueuePaginationDto;
}

export class ReportReviewQueueResponseDto {
  @ApiProperty({ type: ReportReviewQueueListDataDto })
  data!: ReportReviewQueueListDataDto;

  @ApiProperty({ type: ReportReviewQueueMetaDto })
  meta!: ReportReviewQueueMetaDto;
}
