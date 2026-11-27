import { describe, expect, it } from 'vitest';

import { Prisma } from '@generated/prisma/client.js';

import {
  isSerializationConflict,
  isUniqueViolationOn,
} from './prisma-errors.js';

const known = (code: string, meta?: Record<string, unknown>) =>
  new Prisma.PrismaClientKnownRequestError('failed', {
    code,
    clientVersion: 'test',
    ...(meta ? { meta } : {}),
  });

const driverAdapterError = (cause: Record<string, unknown>) => {
  const error = new Error(String(cause.kind), { cause });
  error.name = 'DriverAdapterError';
  return error;
};

const constraint = {
  index: 'report_periods_cycle_type_id_start_date_key',
  fields: ['cycle_type_id', 'start_date'],
};

describe('isSerializationConflict', () => {
  it('matches only P2034 known request errors', () => {
    expect(isSerializationConflict(known('P2034'))).toBe(true);
    expect(isSerializationConflict(known('P2002'))).toBe(false);
    expect(isSerializationConflict(new Error('P2034'))).toBe(false);
  });

  it('matches a driver adapter write conflict raised at commit', () => {
    // Shape observed from @prisma/adapter-pg when PostgreSQL aborts the
    // SERIALIZABLE transaction on COMMIT (SQLSTATE 40001).
    expect(
      isSerializationConflict(
        driverAdapterError({
          originalCode: '40001',
          originalMessage:
            'could not serialize access due to read/write dependencies among transactions',
          kind: 'TransactionWriteConflict',
        }),
      ),
    ).toBe(true);
  });

  it('matches a driver adapter deadlock reported as a write conflict', () => {
    expect(
      isSerializationConflict(
        driverAdapterError({
          originalCode: '40P01',
          kind: 'TransactionWriteConflict',
        }),
      ),
    ).toBe(true);
  });

  it('rejects other driver adapter errors and look-alikes', () => {
    expect(
      isSerializationConflict(
        driverAdapterError({
          originalCode: '23505',
          kind: 'UniqueConstraintViolation',
        }),
      ),
    ).toBe(false);
    const plain = new Error('TransactionWriteConflict', {
      cause: { kind: 'TransactionWriteConflict' },
    });
    expect(isSerializationConflict(plain)).toBe(false);
    expect(
      isSerializationConflict({
        name: 'DriverAdapterError',
        cause: { kind: 'TransactionWriteConflict' },
      }),
    ).toBe(false);
  });
});

describe('isUniqueViolationOn', () => {
  it('reads the driver adapter constraint fields', () => {
    const error = known('P2002', {
      driverAdapterError: {
        cause: { constraint: { fields: ['start_date', 'cycle_type_id'] } },
      },
    });
    expect(isUniqueViolationOn(error, constraint)).toBe(true);
  });

  it('reads the driver adapter constraint index', () => {
    const error = known('P2002', {
      driverAdapterError: {
        cause: { constraint: { index: constraint.index } },
      },
    });
    expect(isUniqueViolationOn(error, constraint)).toBe(true);
  });

  it('falls back to meta.target', () => {
    expect(
      isUniqueViolationOn(
        known('P2002', { target: ['cycle_type_id', 'start_date'] }),
        constraint,
      ),
    ).toBe(true);
  });

  it('rejects other constraints, codes and unknown targets', () => {
    expect(
      isUniqueViolationOn(
        known('P2002', { target: ['cycle_type_id'] }),
        constraint,
      ),
    ).toBe(false);
    expect(isUniqueViolationOn(known('P2002'), constraint)).toBe(false);
    expect(
      isUniqueViolationOn(
        known('P2025', { target: constraint.fields }),
        constraint,
      ),
    ).toBe(false);
  });
});
