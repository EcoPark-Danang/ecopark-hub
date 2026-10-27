import type { SessionUser } from '@/types/session';

export type AuthResult = {
  user: SessionUser;
};

export type RegisterResult = {
  status: 'pending';
};
