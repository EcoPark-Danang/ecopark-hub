'use client';

import {
  type ReactNode,
  createContext,
  useContext,
  useMemo,
  useState,
} from 'react';

export type AuthAccountType = 'business' | 'staff';

type AuthRoleContextValue = {
  accountType: AuthAccountType;
  setAccountType: (accountType: AuthAccountType) => void;
};

const defaultAuthRoleContext: AuthRoleContextValue = {
  accountType: 'business',
  setAccountType: () => undefined,
};

const AuthRoleContext = createContext<AuthRoleContextValue>(
  defaultAuthRoleContext,
);

export function AuthRoleProvider({ children }: { children: ReactNode }) {
  const [accountType, setAccountType] = useState<AuthAccountType>('business');
  const value = useMemo(() => ({ accountType, setAccountType }), [accountType]);

  return (
    <AuthRoleContext.Provider value={value}>
      {children}
    </AuthRoleContext.Provider>
  );
}

export function useAuthRole() {
  return useContext(AuthRoleContext);
}
