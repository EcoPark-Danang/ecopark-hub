import { ApiProperty } from '@nestjs/swagger';
import { getSchemaPath } from '@nestjs/swagger';

export class BusinessLoginRequestDto {
  @ApiProperty({ enum: ['business'], example: 'business' })
  type!: 'business';

  @ApiProperty({ example: '0401234567', pattern: '^\\d{10}(-\\d{3})?$' })
  taxCode!: string;

  @ApiProperty({ format: 'password', minLength: 1 })
  password!: string;
}

export class StaffLoginRequestDto {
  @ApiProperty({ enum: ['staff'], example: 'staff' })
  type!: 'staff';

  @ApiProperty({ example: 'admin@ecopark.local', format: 'email' })
  email!: string;

  @ApiProperty({ format: 'password', minLength: 1 })
  password!: string;
}

export class RefreshTokenRequestDto {
  @ApiProperty({ minLength: 40 })
  refreshToken!: string;
}

export class LogoutRequestDto {
  @ApiProperty({ minLength: 40, required: false })
  refreshToken?: string;
}

export class TokenPasswordRequestDto {
  @ApiProperty({ minLength: 40 })
  token!: string;

  @ApiProperty({ format: 'password', minLength: 8 })
  password!: string;
}

export class BusinessPasswordResetRequestDto {
  @ApiProperty({ enum: ['business'], example: 'business' })
  type!: 'business';

  @ApiProperty({ example: '0401234567', pattern: '^\\d{10}(-\\d{3})?$' })
  taxCode!: string;
}

export class StaffPasswordResetRequestDto {
  @ApiProperty({ enum: ['staff'], example: 'staff' })
  type!: 'staff';

  @ApiProperty({ example: 'admin@ecopark.local', format: 'email' })
  email!: string;
}

export const AUTH_SWAGGER_MODELS = [
  BusinessLoginRequestDto,
  StaffLoginRequestDto,
  BusinessPasswordResetRequestDto,
  StaffPasswordResetRequestDto,
] as const;

export const LOGIN_REQUEST_BODY = {
  schema: {
    discriminator: { propertyName: 'type' },
    oneOf: [
      { $ref: getSchemaPath(BusinessLoginRequestDto) },
      { $ref: getSchemaPath(StaffLoginRequestDto) },
    ],
  },
};

export const PASSWORD_RESET_REQUEST_BODY = {
  schema: {
    discriminator: { propertyName: 'type' },
    oneOf: [
      { $ref: getSchemaPath(BusinessPasswordResetRequestDto) },
      { $ref: getSchemaPath(StaffPasswordResetRequestDto) },
    ],
  },
};
