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
