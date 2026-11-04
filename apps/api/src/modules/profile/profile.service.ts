import { Inject, Injectable } from '@nestjs/common';

import { ERROR_CATALOG } from '@ecopark-hub/api-contract';

import { PasswordService } from '@modules/auth/index.js';
import { AppError } from '@shared/errors/app-error.js';
import { ErrorCode } from '@shared/errors/error-code.js';

import { ProfileMapper } from './profile.mapper.js';
import { ProfileRepository } from './profile.repository.js';

@Injectable()
export class ProfileService {
  constructor(
    @Inject(ProfileRepository) private readonly repository: ProfileRepository,
    @Inject(PasswordService) private readonly passwords: PasswordService,
    @Inject(ProfileMapper) private readonly mapper: ProfileMapper,
  ) {}

  async getProfile(userId: number) {
    const user = await this.findUser(userId);
    return { user: this.mapper.toProfile(user) };
  }

  async updateProfile(
    userId: number,
    input: { fullName: string; phone: string | null },
  ) {
    await this.repository.updateProfile(userId, {
      fullName: input.fullName,
      phone: input.phone,
    });
    return this.getProfile(userId);
  }

  async changePassword(
    userId: number,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    const user = await this.findUser(userId);
    if (
      !user.passwordHash ||
      !(await this.passwords.verify(user.passwordHash, currentPassword))
    ) {
      throw new AppError({
        code: ErrorCode.VALIDATION_ERROR,
        message: ERROR_CATALOG.VALIDATION_ERROR.message,
        status: 400,
        details: {
          issues: [
            {
              path: 'currentPassword',
              message: 'Mật khẩu hiện tại không đúng.',
            },
          ],
        },
      });
    }
    const passwordHash = await this.passwords.hash(newPassword);
    await this.repository.updatePassword(userId, passwordHash);
    await this.repository.revokeSessions(userId);
  }

  private async findUser(userId: number) {
    const user = await this.repository.findActiveUser(userId);
    if (!user) {
      throw new AppError({
        code: ErrorCode.NOT_FOUND,
        message: 'Không tìm thấy hồ sơ.',
        status: 404,
      });
    }
    return user;
  }
}
