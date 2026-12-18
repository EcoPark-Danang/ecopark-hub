import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import type {
  BusinessOverview,
  BusinessOverviewAccount,
} from '@ecopark-hub/api-contract';

import {
  BUSINESS_FIELD_LIMITS,
  BUSINESS_INVITATION_STATUSES,
  BUSINESS_OPERATING_STATUSES,
  BUSINESS_QUERY_LIMITS,
  BUSINESS_TAX_CODE_PATTERN,
} from './businesses.constants.js';

export class CreateBusinessRequestDto {
  @ApiProperty({
    example: 'Công ty TNHH Ecopark Example',
    minLength: BUSINESS_FIELD_LIMITS.nameMinLength,
    maxLength: BUSINESS_FIELD_LIMITS.nameMaxLength,
  })
  name!: string;

  @ApiProperty({
    example: '0401234567',
    pattern: BUSINESS_TAX_CODE_PATTERN.source,
    maxLength: BUSINESS_FIELD_LIMITS.taxCodeMaxLength,
  })
  taxCode!: string;

  @ApiProperty({
    example: 'contact@example.com',
    format: 'email',
    maxLength: BUSINESS_FIELD_LIMITS.emailMaxLength,
  })
  email!: string;

  @ApiProperty({
    example: '0900000000',
    minLength: BUSINESS_FIELD_LIMITS.phoneMinLength,
    maxLength: BUSINESS_FIELD_LIMITS.phoneMaxLength,
  })
  phone!: string;

  @ApiProperty({
    example: 'Đà Nẵng',
    minLength: BUSINESS_FIELD_LIMITS.addressMinLength,
    maxLength: BUSINESS_FIELD_LIMITS.addressMaxLength,
  })
  address!: string;

  @ApiProperty({ example: 1, minimum: BUSINESS_QUERY_LIMITS.minId })
  zoneId!: number;

  @ApiProperty({ enum: [...BUSINESS_OPERATING_STATUSES] })
  operatingStatus!: (typeof BUSINESS_OPERATING_STATUSES)[number];

  @ApiPropertyOptional({ default: false })
  isFdi?: boolean;

  @ApiPropertyOptional({
    example: 1,
    minimum: 1,
    description: 'A recurring cycle type; supplementary is rejected.',
  })
  reportCycleTypeId?: number;
}

export class UpdateBusinessRequestDto {
  @ApiPropertyOptional({
    example: 'Công ty TNHH Ecopark Example',
    minLength: BUSINESS_FIELD_LIMITS.nameMinLength,
    maxLength: BUSINESS_FIELD_LIMITS.nameMaxLength,
  })
  name?: string;

  @ApiPropertyOptional({
    example: 'contact@example.com',
    format: 'email',
    maxLength: BUSINESS_FIELD_LIMITS.emailMaxLength,
    nullable: true,
  })
  email?: string | null;

  @ApiPropertyOptional({
    example: '0900000000',
    minLength: BUSINESS_FIELD_LIMITS.phoneMinLength,
    maxLength: BUSINESS_FIELD_LIMITS.phoneMaxLength,
    nullable: true,
  })
  phone?: string | null;

  @ApiPropertyOptional({
    example: 'Đà Nẵng',
    minLength: BUSINESS_FIELD_LIMITS.addressMinLength,
    maxLength: BUSINESS_FIELD_LIMITS.addressMaxLength,
    nullable: true,
  })
  address?: string | null;

  @ApiPropertyOptional({ enum: [...BUSINESS_OPERATING_STATUSES] })
  operatingStatus?: (typeof BUSINESS_OPERATING_STATUSES)[number];

  @ApiPropertyOptional()
  isFdi?: boolean;

  @ApiPropertyOptional({
    example: 1,
    minimum: 1,
    nullable: true,
    description:
      'A recurring cycle type; supplementary is rejected. Locked for the current year once the business has a recurring report in it (CYCLE_LOCKED_FOR_YEAR).',
  })
  reportCycleTypeId?: number | null;
}

export class SendInvitationRequestDto {
  @ApiPropertyOptional({
    example: 'contact@example.com',
    format: 'email',
    maxLength: BUSINESS_FIELD_LIMITS.emailMaxLength,
    description:
      'Saved on the business and its not-yet-activated account before the invitation is sent. Omit to use the current email.',
  })
  email?: string;
}

export class BusinessDetailZoneResponseDto {
  @ApiProperty({ example: 1, minimum: 1 })
  id!: number;

  @ApiProperty({ example: 'KCN Hòa Khánh' })
  name!: string;
}

export class BusinessDetailDataResponseDto {
  @ApiProperty({ example: 101, minimum: 1 })
  id!: number;

  @ApiProperty({ example: 'Công ty A' })
  name!: string;

  @ApiProperty({ example: '0101234567' })
  taxCode!: string;

  @ApiProperty({ nullable: true, example: 'contact@example.com' })
  email!: string | null;

  @ApiProperty({ nullable: true, example: '0900000000' })
  phone!: string | null;

  @ApiProperty({ nullable: true, example: 'KCN Hòa Khánh, Đà Nẵng' })
  address!: string | null;

  @ApiProperty({ type: BusinessDetailZoneResponseDto })
  zone!: BusinessDetailZoneResponseDto;

  @ApiProperty({ enum: [...BUSINESS_OPERATING_STATUSES], example: 'active' })
  operatingStatus!: (typeof BUSINESS_OPERATING_STATUSES)[number];

  @ApiProperty({ example: false })
  isFdi!: boolean;

  @ApiProperty({ nullable: true, example: 1 })
  reportCycleTypeId!: number | null;

  @ApiProperty({ nullable: true, example: 2026 })
  reportCycleLockedYear!: number | null;
}

export class BusinessDetailResponseDto {
  @ApiProperty({ type: BusinessDetailDataResponseDto })
  data!: BusinessDetailDataResponseDto;
}

export class BusinessOverviewAccountResponseDto {
  @ApiProperty({
    enum: [...BUSINESS_INVITATION_STATUSES],
  })
  status!: BusinessOverviewAccount['status'];

  @ApiProperty({ nullable: true, format: 'date-time' })
  invitedAt!: string | null;

  @ApiProperty({ nullable: true, format: 'date-time' })
  onboardedAt!: string | null;
}

export class BusinessOverviewDataResponseDto {
  @ApiProperty({ example: 101, minimum: 1 })
  id!: number;

  @ApiProperty({ example: 'Công ty A' })
  name!: string;

  @ApiProperty({ example: '0101234567' })
  taxCode!: string;

  @ApiProperty({ nullable: true, example: 'contact@example.com' })
  email!: string | null;

  @ApiProperty({ nullable: true, example: '0900000000' })
  phone!: string | null;

  @ApiProperty({ nullable: true, example: 'KCN Hòa Khánh, Đà Nẵng' })
  address!: string | null;

  @ApiProperty({ type: BusinessDetailZoneResponseDto })
  zone!: BusinessDetailZoneResponseDto;

  @ApiProperty({ enum: [...BUSINESS_OPERATING_STATUSES], example: 'active' })
  operatingStatus!: (typeof BUSINESS_OPERATING_STATUSES)[number];

  @ApiProperty({ example: false })
  isFdi!: boolean;

  @ApiProperty({ nullable: true, example: 1 })
  reportCycleTypeId!: number | null;

  @ApiProperty({ nullable: true, example: 2026 })
  reportCycleLockedYear!: number | null;

  @ApiProperty({ type: BusinessOverviewAccountResponseDto, nullable: true })
  account!: BusinessOverview['account'];

  @ApiProperty({ format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ format: 'date-time' })
  updatedAt!: string;
}

export class BusinessOverviewResponseDto {
  @ApiProperty({ type: BusinessOverviewDataResponseDto })
  data!: BusinessOverviewDataResponseDto;
}
