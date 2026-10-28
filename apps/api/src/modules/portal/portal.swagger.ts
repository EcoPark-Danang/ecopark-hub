import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ConfirmBusinessOnboardingRequestDto {
  @ApiProperty({ example: 'Công ty TNHH Ecopark Example', minLength: 2 })
  name!: string;

  @ApiProperty({ example: 'contact@example.com', format: 'email' })
  email!: string;

  @ApiProperty({ example: '0900000000' })
  phone!: string;

  @ApiProperty({ example: 'KCN Hòa Khánh, Đà Nẵng' })
  address!: string;

  @ApiProperty({ enum: ['active', 'temporarily_closed', 'closed'] })
  operatingStatus!: 'active' | 'temporarily_closed' | 'closed';

  @ApiProperty({ default: false })
  isFdi!: boolean;

  @ApiPropertyOptional({ example: 1, nullable: true })
  reportCycleTypeId!: number | null;
}
