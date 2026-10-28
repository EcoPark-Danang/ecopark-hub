import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateProfileRequestDto {
  @ApiProperty({ example: 'Nguyễn Văn An', minLength: 2 })
  fullName!: string;

  @ApiPropertyOptional({ example: '0900000000', nullable: true })
  phone!: string | null;
}

export class ChangePasswordRequestDto {
  @ApiProperty({ format: 'password', minLength: 1 })
  currentPassword!: string;

  @ApiProperty({ format: 'password', minLength: 8 })
  newPassword!: string;

  @ApiProperty({ format: 'password', minLength: 1 })
  confirmPassword!: string;
}
