import { describe, expect, it } from 'vitest';

import { Prisma } from '@generated/prisma/client.js';

import { readStoredOptions, toNumber, toRadio } from './values.js';

const CODES = ['legal', 'quality', 'other'] as const;

describe('readStoredOptions', () => {
  it('splits codes and the other text in stored order', () => {
    expect(
      readStoredOptions(['quality', 'other:Kho bãi', 'legal'], CODES),
    ).toEqual({ codes: ['quality', 'other', 'legal'], other: 'Kho bãi' });
  });

  it('keeps colons inside the other text', () => {
    expect(readStoredOptions(['other:Giờ: ca đêm'], CODES)).toEqual({
      codes: ['other'],
      other: 'Giờ: ca đêm',
    });
  });

  it('reads a bare other code with empty text', () => {
    expect(readStoredOptions(['other'], CODES)).toEqual({
      codes: ['other'],
      other: '',
    });
  });

  it('drops unknown and repeated codes', () => {
    expect(
      readStoredOptions(['legal', 'unknown', 'legal', 'other:A'], CODES),
    ).toEqual({ codes: ['legal', 'other'], other: 'A' });
  });

  it('reads nothing from an empty or missing column', () => {
    expect(readStoredOptions([], CODES)).toEqual({ codes: [], other: '' });
    expect(readStoredOptions(undefined, CODES)).toEqual({
      codes: [],
      other: '',
    });
  });
});

describe('toNumber', () => {
  it('keeps zero and returns null for a missing value', () => {
    expect(toNumber(new Prisma.Decimal('0'))).toBe(0);
    expect(toNumber(new Prisma.Decimal('12.5'))).toBe(12.5);
    expect(toNumber(null)).toBeNull();
  });
});

describe('toRadio', () => {
  it('maps true, false and a missing value', () => {
    expect(toRadio(true, 'yes', 'no')).toBe('yes');
    expect(toRadio(false, 'yes', 'no')).toBe('no');
    expect(toRadio(null, 'yes', 'no')).toBeNull();
  });
});
