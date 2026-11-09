import { afterEach, describe, expect, it } from 'vitest';

import { BUSINESS_MESSAGES } from '@/features/businesses/messages';

import {
  resetBusinessesMockState,
  setMockBusinessReportCount,
} from './businesses';

describe('mock business delete handler', () => {
  afterEach(() => resetBusinessesMockState());

  it('returns the canonical conflict when an uninvited business has reports', async () => {
    setMockBusinessReportCount(2, 1);

    const response = await fetch('http://localhost:3000/api/businesses/2', {
      method: 'DELETE',
    });

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toEqual({
      error: {
        code: 'CONFLICT',
        message: BUSINESS_MESSAGES.api.deletionBlocked,
      },
    });
  });
});
