import 'server-only';

import { SessionUnavailable } from '@/components/shared/SessionUnavailable';
import { getCurrentUser } from '@/lib/auth/current-user';
import { roleHome } from '@/types/role';

import { getReportSetup } from '../api/report-setup.server';
import { Step0ReportSetup } from './Step0ReportSetup';

export async function Step0ReportSetupContent() {
  const session = await getCurrentUser();

  if (session.status === 'unavailable') {
    return <SessionUnavailable />;
  }

  const { role } = session.user;
  const businessLocked = role === 'business';
  const setup = await getReportSetup(session.accessToken);
  // Staff with a single business get it preselected, so load its periods too.
  const onlyBusiness =
    !businessLocked && setup.businesses.length === 1
      ? setup.businesses[0]
      : undefined;
  const { periods } = onlyBusiness
    ? await getReportSetup(session.accessToken, onlyBusiness.id)
    : setup;

  return (
    <Step0ReportSetup
      backHref={roleHome(role)}
      businessLocked={businessLocked}
      businesses={setup.businesses}
      initialPeriods={periods}
      now={new Date().toISOString()}
    />
  );
}
