import { describe, expect, it, vi } from 'vitest';

import { isEnveloped } from '@shared/dto/api-response.js';

import { BusinessesController } from './businesses.controller.js';
import type { BusinessesService } from './businesses.service.js';

describe('BusinessesController API Contract', () => {
  const mockBusinessesService = {
    findAll: vi.fn(),
    create: vi.fn(),
    invite: vi.fn(),
    inviteBulk: vi.fn(),
  } as unknown as BusinessesService;

  const controller = new BusinessesController(mockBusinessesService);

  it('applies default pagination parameters and returns enveloped data with pagination meta', async () => {
    vi.mocked(mockBusinessesService.findAll).mockResolvedValueOnce({
      items: [],
      total: 0,
      stats: { total: 0, uninvited: 0, invited: 0, active: 0, disabled: 0 },
      pagination: {
        type: 'offset',
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 0,
      },
    });

    const result = await controller.findAll();

    expect(mockBusinessesService.findAll).toHaveBeenCalledWith({
      search: undefined,
      zoneId: undefined,
      status: undefined,
      page: 1,
      limit: 20,
    });

    expect(isEnveloped(result)).toBe(true);
    expect(result).toMatchObject({
      data: {
        items: [],
        total: 0,
        stats: { total: 0, uninvited: 0, invited: 0, active: 0, disabled: 0 },
      },
      meta: {
        pagination: {
          type: 'offset',
          page: 1,
          limit: 20,
          total: 0,
          totalPages: 0,
        },
      },
    });
  });

  it('parses valid custom pagination parameters and filter options', async () => {
    vi.mocked(mockBusinessesService.findAll).mockResolvedValueOnce({
      items: [],
      total: 80,
      stats: { total: 80, uninvited: 20, invited: 30, active: 30, disabled: 0 },
      pagination: {
        type: 'offset',
        page: 3,
        limit: 15,
        total: 80,
        totalPages: 6,
      },
    });

    const result = await controller.findAll(
      'Cong ty',
      '2',
      'active',
      '3',
      '15',
    );

    expect(mockBusinessesService.findAll).toHaveBeenCalledWith({
      search: 'Cong ty',
      zoneId: 2,
      status: 'active',
      page: 3,
      limit: 15,
    });

    expect(result.meta?.pagination).toEqual({
      type: 'offset',
      page: 3,
      limit: 15,
      total: 80,
      totalPages: 6,
    });
  });

  it('rejects invalid pagination input such as page < 1 or limit > 100', async () => {
    await expect(
      controller.findAll(undefined, undefined, undefined, '0', '20'),
    ).rejects.toThrow();

    await expect(
      controller.findAll(undefined, undefined, undefined, '1', '101'),
    ).rejects.toThrow();
  });
});
