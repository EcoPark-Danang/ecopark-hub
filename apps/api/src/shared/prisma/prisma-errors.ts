import { Prisma } from '@generated/prisma/client.js';

export type UniqueConstraint = {
  /** PostgreSQL index name, e.g. `reports_business_id_period_id_key`. */
  index: string;
  /** Column names of the index, in any order. */
  fields: readonly string[];
};

/** Serializable transaction aborted by PostgreSQL; safe to retry. */
export function isSerializationConflict(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2034'
  );
}

/** True when the error is a P2002 raised by the given unique constraint. */
export function isUniqueViolationOn(
  error: unknown,
  constraint: UniqueConstraint,
): boolean {
  if (
    !(error instanceof Prisma.PrismaClientKnownRequestError) ||
    error.code !== 'P2002'
  ) {
    return false;
  }

  // Prisma's PostgreSQL adapter exposes the constraint under the driver cause.
  const meta = error.meta as
    | {
        target?: unknown;
        driverAdapterError?: {
          cause?: { constraint?: { fields?: unknown; index?: unknown } };
        };
      }
    | undefined;
  const cause = meta?.driverAdapterError?.cause?.constraint;
  const target = cause?.fields ?? cause?.index ?? meta?.target;
  if (target === constraint.index) return true;
  return (
    Array.isArray(target) &&
    target.length === constraint.fields.length &&
    constraint.fields.every((field) => target.includes(field))
  );
}
