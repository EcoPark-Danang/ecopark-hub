import 'server-only';

import { SessionUnavailable } from '@/components/shared/SessionUnavailable';
import { getBusinessPortal } from '@/features/business-profile/api/business-profile.server';
import { businessListResponseSchema } from '@/features/businesses/schemas';
import { serverFetchPaginated } from '@/lib/api/server';
import { getCurrentUser } from '@/lib/auth/current-user';
import { roleHome } from '@/types/role';

import { REPORTING_PERIODS } from '../config/reporting-periods';
import {
  type ReportSetupBusinessOption,
  Step0ReportSetup,
} from './Step0ReportSetup';

const BUSINESS_OPTIONS_LIMIT = 100;

async function loadInternalBusinessOptions(
  accessToken: string,
): Promise<ReportSetupBusinessOption[]> {
  const { data } = await serverFetchPaginated(
    `/businesses?limit=${BUSINESS_OPTIONS_LIMIT}`,
    {
      method: 'GET',
      token: accessToken,
      schema: businessListResponseSchema,
    },
  );

  return data.items.map(({ id, name, taxCode }) => ({ id, name, taxCode }));
}

export async function Step0ReportSetupContent() {
  const session = await getCurrentUser();

  if (session.status === 'unavailable') {
    return <SessionUnavailable />;
  }

  const { role } = session.user;
  const businessLocked = role === 'business';
  const businesses = businessLocked
    ? [await getBusinessPortal(session.accessToken)].map(
        ({ id, name, taxCode }) => ({ id, name, taxCode }),
      )
    : await loadInternalBusinessOptions(session.accessToken);

  return (
    <Step0ReportSetup
      backHref={roleHome(role)}
      businessLocked={businessLocked}
      businesses={businesses}
      now={new Date().toISOString()}
      periods={REPORTING_PERIODS}
    />
  );
}
