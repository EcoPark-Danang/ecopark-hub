import { describe, expect, it, vi } from 'vitest';

import { isEnveloped } from '@shared/dto/api-response.js';

import { UsersController } from './users.controller.js';
import type { UsersService } from './users.service.js';

describe('UsersController API Contract', () => {
  const mockUsersService = {
    findAll: vi.fn(),
    create: vi.fn(),
    resendInvitation: vi.fn(),
    disable: vi.fn(),
  } as unknown as UsersService;

  const controller = new UsersController(mockUsersService);

  it('applies default pagination parameters (page=1, limit=20) and envelopes response', async () => {
    vi.mocked(mockUsersService.findAll).mockResolvedValueOnce({
      items: [],
      total: 0,
      stats: { total: 0, invited: 0, active: 0, disabled: 0 },
      pagination: {
        type: 'offset',
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 0,
      },
    });

    const mockRequest = {
      protocol: 'http',
      get: vi.fn().mockReturnValue('localhost:3000'),
      originalUrl: '/api/users',
    } as unknown as Parameters<typeof controller.findAll>[0];

    const result = await controller.findAll(mockRequest);

    expect(mockUsersService.findAll).toHaveBeenCalledWith({
      page: 1,
      limit: 20,
    });

    expect(isEnveloped(result)).toBe(true);
    expect(result).toMatchObject({
      data: {
        items: [],
        total: 0,
        stats: { total: 0, invited: 0, active: 0, disabled: 0 },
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

  it('parses custom page, limit, and filter parameters', async () => {
    vi.mocked(mockUsersService.findAll).mockResolvedValueOnce({
      items: [],
      total: 55,
      stats: { total: 55, invited: 10, active: 40, disabled: 5 },
      pagination: {
        type: 'offset',
        page: 2,
        limit: 10,
        total: 55,
        totalPages: 6,
      },
    });

    const mockRequest = {
      protocol: 'http',
      get: vi.fn().mockReturnValue('localhost:3000'),
      originalUrl:
        '/api/users?page=2&limit=10&role=officer&status=active&search=Nguyen',
    } as unknown as Parameters<typeof controller.findAll>[0];

    const result = await controller.findAll(mockRequest);

    expect(mockUsersService.findAll).toHaveBeenCalledWith({
      page: 2,
      limit: 10,
      role: 'officer',
      status: 'active',
      search: 'Nguyen',
    });

    expect(result.meta?.pagination).toEqual({
      type: 'offset',
      page: 2,
      limit: 10,
      total: 55,
      totalPages: 6,
    });
  });

  it('rejects invalid pagination values such as page=0 or limit>100', () => {
    const mockRequestInvalidPage = {
      protocol: 'http',
      get: vi.fn().mockReturnValue('localhost:3000'),
      originalUrl: '/api/users?page=0',
    } as unknown as Parameters<typeof controller.findAll>[0];

    expect(() => controller.findAll(mockRequestInvalidPage)).toThrow();

    const mockRequestInvalidLimit = {
      protocol: 'http',
      get: vi.fn().mockReturnValue('localhost:3000'),
      originalUrl: '/api/users?limit=101',
    } as unknown as Parameters<typeof controller.findAll>[0];

    expect(() => controller.findAll(mockRequestInvalidLimit)).toThrow();
  });
});
