import { describe, expect, it, vi } from 'vitest';

import { AuthRepository } from './auth.repository.js';

describe('AuthRepository.findActivationUser', () => {
  it('selects only the activation preview fields', async () => {
    const findUnique = vi.fn().mockResolvedValue(null);
    const repository = new AuthRepository({ user: { findUnique } } as never);

    await repository.findActivationUser(7);

    expect(findUnique).toHaveBeenCalledWith({
      where: { id: 7 },
      select: {
        email: true,
        fullName: true,
        role: true,
        status: true,
        business: {
          select: {
            name: true,
            taxCode: true,
          },
        },
      },
    });
  });
});
