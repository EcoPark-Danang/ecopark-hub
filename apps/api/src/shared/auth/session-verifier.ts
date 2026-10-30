export const SESSION_VERIFIER = Symbol('SESSION_VERIFIER');

export type AuthenticatedPrincipal = {
  id: number;
  role: string;
  status: string;
  businessId: number | null;
};

export interface SessionVerifier {
  verify(
    sessionId: number,
    userId: number,
  ): Promise<AuthenticatedPrincipal | null>;
}
