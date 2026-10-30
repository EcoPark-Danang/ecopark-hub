import { Injectable } from '@nestjs/common';

@Injectable()
export class PortalMapper {
  toBusinessPortal(
    account: { onboardedAt: Date | null; business: unknown },
    reportCycleTypes: unknown[],
  ) {
    return {
      ...((account.business ?? {}) as object),
      onboardedAt: account.onboardedAt,
      reportCycleTypes,
    };
  }
}
