import { describe, expect, it, vi } from 'vitest';

import { isEnveloped } from '@shared/dto/api-response.js';

import { BusinessesController } from './businesses.controller.js';
import type { BusinessesService } from './businesses.service.js';
import { businessesQuerySchema } from './dto/businesses-query.dto.js';

describe('BusinessesController API Contract', () => {
  const mockBusinessesService = {
    findAll: vi.fn(),
    getById: vi.fn(),
    getOverview: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    invite: vi.fn(),
    inviteBulk: vi.fn(),
  } as unknown as BusinessesService;

  const controller = new BusinessesController(mockBusinessesService);

  it('returns an enveloped business detail for the authenticated actor', async () => {
    vi.mocked(mockBusinessesService.getById).mockResolvedValueOnce({
      id: 11,
      name: 'Example Co',
      taxCode: '0401234567',
      email: null,
      phone: null,
      address: 'Da Nang',
      zone: { id: 1, name: 'KCN Hòa Khánh' },
      operatingStatus: 'active',
      isFdi: false,
      reportCycleTypeId: null,
      reportCycleLockedYear: null,
    });

    const result = await controller.getById(
      { user: { sub: 7, role: 'business' } } as never,
      11,
    );

    expect(mockBusinessesService.getById).toHaveBeenCalledWith(11, {
      id: 7,
      role: 'business',
    });
    expect(result).toMatchObject({
      data: {
        id: 11,
        zone: { id: 1, name: 'KCN Hòa Khánh' },
      },
    });
  });

  it('returns an enveloped business overview for the authenticated internal actor', async () => {
    vi.mocked(mockBusinessesService.getOverview).mockResolvedValueOnce({
      id: 11,
      name: 'Example Co',
      account: null,
    } as never);

    const result = await controller.getOverview(
      { user: { sub: 7, role: 'viewer' } } as never,
      11,
    );

    expect(mockBusinessesService.getOverview).toHaveBeenCalledWith(11, {
      id: 7,
      role: 'viewer',
    });
    expect(isEnveloped(result)).toBe(true);
    expect(result).toMatchObject({
      data: { id: 11, name: 'Example Co', account: null },
    });
  });

  it('passes the invitation email to the service', async () => {
    vi.mocked(mockBusinessesService.invite).mockResolvedValueOnce({
      status: 'sent',
    });

    const result = await controller.invite(
      { user: { sub: 7, role: 'admin' } } as never,
      11,
      { email: 'a@x.vn' },
    );

    expect(mockBusinessesService.invite).toHaveBeenCalledWith(11, 7, {
      email: 'a@x.vn',
    });
    expect(result).toMatchObject({ data: { status: 'sent' } });
  });

  it('throws UNAUTHORIZED when the overview actor is missing', async () => {
    await expect(
      controller.getOverview({ user: undefined } as never, 11),
    ).rejects.toMatchObject({ code: 'UNAUTHORIZED', status: 401 });
    expect(mockBusinessesService.getOverview).not.toHaveBeenCalled();
  });

  it('applies default pagination parameters and returns enveloped data with pagination meta', async () => {
    vi.mocked(mockBusinessesService.findAll).mockResolvedValueOnce({
      items: [],
      total: 0,
      stats: { total: 0, uninvited: 0, pending: 0, activated: 0, disabled: 0 },
      pagination: {
        type: 'offset',
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 0,
      },
    });

    const result = await controller.findAll(businessesQuerySchema.parse({}));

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
        stats: {
          total: 0,
          uninvited: 0,
          pending: 0,
          activated: 0,
          disabled: 0,
        },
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
      stats: {
        total: 80,
        uninvited: 20,
        pending: 30,
        activated: 30,
        disabled: 0,
      },
      pagination: {
        type: 'offset',
        page: 3,
        limit: 15,
        total: 80,
        totalPages: 6,
      },
    });

    const result = await controller.findAll({
      search: 'Cong ty',
      zoneId: 2,
      status: 'active',
      page: 3,
      limit: 15,
    });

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

  it('updates a business with the authenticated actor and role', async () => {
    vi.mocked(mockBusinessesService.update).mockResolvedValueOnce({
      id: 11,
      name: 'Updated Co',
    } as never);

    const result = await controller.update(
      { user: { sub: 7, role: 'admin' } } as never,
      11,
      { name: 'Updated Co' },
    );

    expect(mockBusinessesService.update).toHaveBeenCalledWith(
      11,
      { name: 'Updated Co' },
      7,
      'admin',
    );
    expect(result).toMatchObject({ data: { id: 11, name: 'Updated Co' } });
  });

  it('soft-deletes a business with the authenticated actor', async () => {
    vi.mocked(mockBusinessesService.remove).mockResolvedValueOnce({
      id: 11,
      deletedAt: '2026-11-09T00:00:00.000Z',
    });

    const result = await controller.remove(
      { user: { sub: 7, role: 'admin' } } as never,
      11,
    );

    expect(mockBusinessesService.remove).toHaveBeenCalledWith(11, 7);
    expect(result).toMatchObject({ data: { id: 11 } });
  });

  it('returns the standard unauthorized error when the actor is missing', async () => {
    await expect(
      controller.remove({ user: undefined } as never, 11),
    ).rejects.toMatchObject({ code: 'UNAUTHORIZED', status: 401 });
  });
});
