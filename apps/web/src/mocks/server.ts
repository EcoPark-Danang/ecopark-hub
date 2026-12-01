import { setupServer } from 'msw/node';

import { authHandlers } from './handlers/auth';
import { businessesHandlers } from './handlers/businesses';
import { portalHandlers } from './handlers/portal';
import { profileHandlers } from './handlers/profile';
import { reportPeriodsHandlers } from './handlers/report-periods';
import { usersHandlers } from './handlers/users';

export const server = setupServer(
  ...authHandlers,
  ...profileHandlers,
  ...reportPeriodsHandlers,
  ...portalHandlers,
  ...businessesHandlers,
  ...usersHandlers,
);
