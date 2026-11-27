import { Injectable } from '@nestjs/common';

@Injectable()
export class PortalMapper {
  toBusinessPortal(
    account: { onboardedAt: Date | null; business: unknown },
    reportCycleTypes: unknown[],
    reportCycleLockedYear: number | null,
  ) {
    return {
      ...((account.business ?? {}) as object),
      reportCycleLockedYear,
      onboardedAt: account.onboardedAt,
      reportCycleTypes,
    };
  }
}
