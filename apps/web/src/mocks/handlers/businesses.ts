import { HttpResponse, http } from 'msw';

import { getZoneName } from '@/config/zones';
import { buildClientPaginationMeta } from '@/lib/api/pagination';

import { mockBusinesses } from '../fixtures/businesses';

const API = '*/api';

// In-memory clone to allow mutations (invitations) in the session
let businesses = [...mockBusinesses];

export const businessesHandlers = [
  // GET /api/businesses (list with search, status, zone filter)
  http.get(`${API}/businesses`, ({ request }) => {
    const url = new URL(request.url);
    const search = url.searchParams.get('search')?.toLowerCase();
    const zoneId = url.searchParams.get('zoneId');
    const status = url.searchParams.get('status');

    let filtered = [...businesses];

    if (search) {
      filtered = filtered.filter(
        (b) =>
          b.name.toLowerCase().includes(search) ||
          b.taxCode.includes(search) ||
          (b.email && b.email.toLowerCase().includes(search)),
      );
    }

    if (zoneId && zoneId !== 'all') {
      filtered = filtered.filter((b) => b.zoneId === Number(zoneId));
    }

    if (status && status !== 'all') {
      filtered = filtered.filter((b) => b.invitationStatus === status);
    }

    const total = filtered.length;
    const stats = {
      total: businesses.length,
      uninvited: businesses.filter((b) => b.invitationStatus === 'uninvited')
        .length,
      invited: businesses.filter(
        (b) =>
          b.invitationStatus === 'invited' || b.invitationStatus === 'expired',
      ).length,
      active: businesses.filter(
        (b) =>
          b.invitationStatus === 'active' || b.invitationStatus === 'onboarded',
      ).length,
    };

    const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number(url.searchParams.get('limit')) || 20),
    );
    const skip = (page - 1) * limit;
    const paginatedItems = filtered.slice(skip, skip + limit);
    const pagination = buildClientPaginationMeta(total, { page, limit });

    return HttpResponse.json({
      data: {
        items: paginatedItems,
        total,
        stats,
      },
      meta: {
        pagination,
      },
    });
  }),

  // POST /api/businesses (create business)
  http.post(`${API}/businesses`, async ({ request }) => {
    const body = (await request.json()) as {
      name: string;
      taxCode: string;
      email: string;
      phone: string;
      address: string;
      zoneId: number;
      operatingStatus: 'active' | 'temporarily_closed' | 'closed';
      isFdi?: boolean;
      reportCycleTypeId?: number;
    };

    const newId =
      businesses.length > 0 ? Math.max(...businesses.map((b) => b.id)) + 1 : 1;
    const newBusiness = {
      id: newId,
      name: body.name,
      taxCode: body.taxCode,
      email: body.email,
      phone: body.phone,
      address: body.address,
      zoneId: body.zoneId,
      zoneName: getZoneName(body.zoneId),
      operatingStatus: body.operatingStatus,
      isFdi: Boolean(body.isFdi),
      invitationStatus: 'uninvited' as const,
      invitedAt: null,
      onboardedAt: null,
      createdAt: new Date().toISOString(),
    };

    businesses.unshift(newBusiness);

    return HttpResponse.json(
      {
        data: newBusiness,
      },
      { status: 201 },
    );
  }),

  // POST /api/businesses/:id/invitation
  http.post(`${API}/businesses/:id/invitation`, ({ params }) => {
    const id = Number(params.id);
    const business = businesses.find((b) => b.id === id);

    if (!business) {
      return HttpResponse.json(
        {
          error: {
            code: 'NOT_FOUND',
            message: 'Doanh nghiệp không tồn tại.',
          },
        },
        { status: 404 },
      );
    }

    if (!business.email) {
      return HttpResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message:
              'Doanh nghiệp chưa có email liên hệ để nhận thư kích hoạt.',
          },
        },
        { status: 400 },
      );
    }

    // Update state to invited
    businesses = businesses.map((b) =>
      b.id === id
        ? {
            ...b,
            invitationStatus: 'invited' as const,
            invitedAt: new Date().toISOString(),
          }
        : b,
    );

    return HttpResponse.json({
      data: {
        status: 'sent',
        businessId: id,
      },
    });
  }),

  // POST /api/businesses/invitations (bulk)
  http.post(`${API}/businesses/invitations`, async ({ request }) => {
    const body = (await request.json()) as { businessIds?: number[] };
    const ids = body.businessIds ?? [];

    let sentCount = 0;
    let failedCount = 0;
    let skippedCount = 0;
    const results: Array<{
      businessId: number;
      status: 'sent' | 'failed' | 'skipped';
      reason?: string;
    }> = [];

    for (const id of ids) {
      const business = businesses.find((b) => b.id === id);
      if (!business) {
        skippedCount++;
        results.push({
          businessId: id,
          status: 'skipped',
          reason: 'Không tìm thấy',
        });
        continue;
      }

      if (!business.email) {
        failedCount++;
        results.push({
          businessId: id,
          status: 'failed',
          reason: 'Thiếu email liên hệ',
        });
        continue;
      }

      sentCount++;
      results.push({ businessId: id, status: 'sent' });
    }

    // Update state in bulk
    const sentIds = new Set(
      results.filter((r) => r.status === 'sent').map((r) => r.businessId),
    );
    businesses = businesses.map((b) =>
      sentIds.has(b.id)
        ? {
            ...b,
            invitationStatus: 'invited' as const,
            invitedAt: new Date().toISOString(),
          }
        : b,
    );

    return HttpResponse.json({
      data: {
        total: ids.length,
        sentCount,
        failedCount,
        skippedCount,
        results,
      },
    });
  }),
];

export function resetMockBusinesses() {
  businesses = [...mockBusinesses];
}
