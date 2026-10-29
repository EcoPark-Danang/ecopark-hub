import { setupServer } from 'msw/node';

import { authHandlers } from './handlers/auth';
import { businessesHandlers } from './handlers/businesses';
import { profileHandlers } from './handlers/profile';
import { usersHandlers } from './handlers/users';

export const server = setupServer(
  ...authHandlers,
  ...profileHandlers,
  ...businessesHandlers,
  ...usersHandlers,
);
