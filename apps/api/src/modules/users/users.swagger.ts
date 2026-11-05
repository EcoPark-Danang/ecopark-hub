import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateUserRequestDto {
  @ApiProperty({ example: 'user@example.com', format: 'email' })
  email!: string;

  @ApiProperty({ example: 'Nguyễn Văn An', minLength: 2, maxLength: 200 })
  fullName!: string;

  @ApiProperty({ enum: ['admin', 'officer', 'viewer', 'data_entry'] })
  role!: 'admin' | 'officer' | 'viewer' | 'data_entry';

  @ApiPropertyOptional({ example: '0900000000', minLength: 8, maxLength: 30 })
  phone?: string;
}

export class UpdateUserRequestDto {
  @ApiProperty({ example: 'Nguyễn Văn An', minLength: 2, maxLength: 200 })
  fullName!: string;

  @ApiProperty({
    example: '0900000000',
    nullable: true,
    minLength: 8,
    maxLength: 30,
  })
  phone!: string | null;

  @ApiPropertyOptional({ enum: ['officer', 'viewer', 'data_entry'] })
  role?: 'officer' | 'viewer' | 'data_entry';
}
