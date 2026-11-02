import { describe, expect, it, vi } from 'vitest';

import { isEnveloped } from '@shared/dto/api-response.js';

import { UsersController } from './users.controller.js';
import type { UsersService } from './users.service.js';

describe('UsersController API Contract', () => {
  const mockUsersService = {
    findAll: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    enable: vi.fn(),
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

  it('validates and envelopes an admin user update', async () => {
    vi.mocked(mockUsersService.update).mockResolvedValueOnce({
      id: 7,
      email: 'officer@example.com',
      fullName: 'Tên mới',
      role: 'officer',
      status: 'active',
      phone: null,
      zoneIds: [],
      invitedAt: null,
      onboardedAt: null,
      lastLoginAt: null,
      invitationExpired: false,
      createdAt: '2026-01-01T00:00:00.000Z',
    });

    const result = await controller.update({ user: { sub: 1 } } as never, 7, {
      fullName: 'Tên mới',
      phone: null,
      role: 'officer',
    });

    expect(mockUsersService.update).toHaveBeenCalledWith(
      7,
      { fullName: 'Tên mới', phone: null, role: 'officer' },
      1,
    );
    expect(isEnveloped(result)).toBe(true);
  });

  it('rejects email and admin role in the update body', () => {
    const request = { user: { sub: 1 } } as never;

    expect(() =>
      controller.update(request, 7, {
        fullName: 'Tên mới',
        phone: null,
        email: 'changed@example.com',
      }),
    ).toThrow();
    expect(() =>
      controller.update(request, 7, {
        fullName: 'Tên mới',
        phone: null,
        role: 'admin',
      }),
    ).toThrow();
  });

  it('envelopes an admin account enablement', async () => {
    vi.mocked(mockUsersService.enable).mockResolvedValueOnce({
      id: 7,
      email: 'officer@example.com',
      fullName: 'Tên cũ',
      role: 'officer',
      status: 'active',
      phone: null,
      zoneIds: [],
      invitedAt: null,
      onboardedAt: null,
      lastLoginAt: null,
      invitationExpired: false,
      createdAt: '2026-01-01T00:00:00.000Z',
    });

    const result = await controller.enable({ user: { sub: 1 } } as never, 7);

    expect(mockUsersService.enable).toHaveBeenCalledWith(7, 1);
    expect(isEnveloped(result)).toBe(true);
  });
});
