import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { ApiError } from './errors';
import { errorResponse } from './to-error-response';

describe('errorResponse', () => {
  it('normalizes validation errors', async () => {
    const result = z.email().safeParse('nope');
    if (result.success) {
      throw new Error('Expected validation to fail');
    }

    const response = errorResponse(result.error);

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'VALIDATION_ERROR' },
    });
  });

  it('preserves ApiError status and code', async () => {
    const response = errorResponse(
      new ApiError({
        status: 403,
        code: 'FORBIDDEN',
        message: 'Forbidden',
      }),
    );

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toEqual({
      error: { code: 'FORBIDDEN', message: 'Forbidden' },
    });
  });

  it('does not leak unknown error details', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const response = errorResponse(new Error('database password leaked'));
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(JSON.stringify(body)).not.toContain('database password leaked');
    consoleSpy.mockRestore();
  });
});
