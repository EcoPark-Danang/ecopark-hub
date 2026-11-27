import { Inject, Injectable } from '@nestjs/common';

import { AppError } from '@shared/errors/app-error.js';
import { ErrorCode } from '@shared/errors/error-code.js';
import { cycleRejectionError } from '@shared/report-periods/cycle-change-errors.js';

import { PortalMapper } from './portal.mapper.js';
import { PortalRepository } from './portal.repository.js';

export type ConfirmBusinessOnboardingInput = {
  name: string;
  email: string;
  phone: string;
  address: string;
  operatingStatus: 'active' | 'temporarily_closed' | 'closed';
  isFdi: boolean;
  reportCycleTypeId: number | null;
};

@Injectable()
export class PortalService {
  constructor(
    @Inject(PortalRepository) private readonly repository: PortalRepository,
    @Inject(PortalMapper) private readonly mapper: PortalMapper,
  ) {}

  async getBusiness(userId: number) {
    const [account, reportCycleTypes] =
      await this.repository.findBusinessPortal(userId);

    if (!account?.business) {
      throw new AppError({
        code: ErrorCode.NOT_FOUND,
        message: 'Không tìm thấy thông tin doanh nghiệp.',
        status: 404,
      });
    }

    const reportCycleLockedYear = await this.repository.findCycleLockedYear(
      account.business.id,
      new Date(Date.now()),
    );

    return this.mapper.toBusinessPortal(
      account,
      reportCycleTypes,
      reportCycleLockedYear,
    );
  }

  async confirmOnboarding(
    userId: number,
    input: ConfirmBusinessOnboardingInput,
  ) {
    const account = await this.repository.findBusinessAccount(userId);

    if (!account?.businessId || !account.business) {
      throw new AppError({
        code: ErrorCode.NOT_FOUND,
        message: 'Không tìm thấy thông tin doanh nghiệp.',
        status: 404,
      });
    }

    const businessId = account.businessId;
    // Also the clock for the cycle lock, so both use the same instant.
    const onboardedAt = new Date(Date.now());
    const outcome = await this.repository.confirmOnboarding(
      userId,
      businessId,
      input,
      onboardedAt,
    );
    if (outcome.status !== 'confirmed') throw cycleRejectionError(outcome);
    const { business } = outcome;
    const reportCycleTypes = await this.repository.listReportCycleTypes();

    return { ...business, reportCycleTypes };
  }
}
