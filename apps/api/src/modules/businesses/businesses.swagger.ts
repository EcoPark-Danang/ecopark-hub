import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
  BUSINESS_FIELD_LIMITS,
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

  @ApiPropertyOptional({ example: 1, minimum: 1 })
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

  @ApiPropertyOptional({ example: 1, minimum: 1, nullable: true })
  reportCycleTypeId?: number | null;
}
