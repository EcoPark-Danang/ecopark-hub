import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateBusinessRequestDto {
  @ApiProperty({ example: 'Công ty TNHH Ecopark Example', minLength: 2 })
  name!: string;

  @ApiProperty({ example: '0401234567', pattern: '^\\d{10}(-\\d{3})?$' })
  taxCode!: string;

  @ApiProperty({ example: 'contact@example.com', format: 'email' })
  email!: string;

  @ApiProperty({ example: '0900000000' })
  phone!: string;

  @ApiProperty({ example: 'Đà Nẵng' })
  address!: string;

  @ApiProperty({ example: 1, minimum: 1 })
  zoneId!: number;

  @ApiProperty({ enum: ['active', 'temporarily_closed', 'closed'] })
  operatingStatus!: 'active' | 'temporarily_closed' | 'closed';

  @ApiPropertyOptional({ default: false })
  isFdi?: boolean;

  @ApiPropertyOptional({ example: 1, minimum: 1 })
  reportCycleTypeId?: number;
}
