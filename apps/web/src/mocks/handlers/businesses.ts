import { HttpResponse, http } from 'msw';

import { getZoneName } from '@/config/zones';
import { BUSINESS_MESSAGES } from '@/features/businesses/messages';
import type { Business } from '@/features/businesses/types';
import { buildClientPaginationMeta } from '@/lib/api/pagination';

import { mockBusinesses } from '../fixtures/businesses';

const API = '*/api';

// In-memory clone to allow mutations (invitations) in the session
let businesses = [...mockBusinesses];
const businessReportCounts = new Map<number, number>([[4, 1]]);

export const businessesHandlers = [
  // GET /api/businesses/:id (business detail used by report step 1)
  http.get(`${API}/businesses/:id`, ({ params }) => {
    const id = Number(params.id);
    const business = businesses.find((item) => item.id === id);
    if (!business) {
      return HttpResponse.json(
        {
          error: { code: 'NOT_FOUND', message: BUSINESS_MESSAGES.api.notFound },
        },
        { status: 404 },
      );
    }

    return HttpResponse.json({
      data: {
        id: business.id,
        name: business.name,
        taxCode: business.taxCode,
        email: business.email,
        phone: business.phone,
        address: business.address,
        zone: { id: business.zoneId, name: business.zoneName },
        operatingStatus: business.operatingStatus,
        isFdi: business.isFdi,
        reportCycleTypeId: business.reportCycleTypeId ?? null,
        reportCycleLockedYear: business.reportCycleLockedYear ?? null,
      },
    });
  }),

  // GET /api/businesses (list with search, status, zone filter)
  http.get(`${API}/businesses`, ({ request }) => {
    const url = new URL(request.url);
    const search = url.searchParams.get('search')?.toLowerCase();
    const zoneId = url.searchParams.get('zoneId');
    const status = url.searchParams.get('status');

    let base = [...businesses];

    if (search) {
      base = base.filter(
        (b) =>
          b.name.toLowerCase().includes(search) ||
          b.taxCode.includes(search) ||
          (b.email && b.email.toLowerCase().includes(search)),
      );
    }

    if (zoneId && zoneId !== 'all') {
      base = base.filter((b) => b.zoneId === Number(zoneId));
    }

    const stats = {
      total: base.length,
      uninvited: base.filter((b) => b.invitationStatus === 'uninvited').length,
      pending: base.filter(
        (b) =>
          b.invitationStatus === 'invited' || b.invitationStatus === 'expired',
      ).length,
      activated: base.filter(
        (b) =>
          b.invitationStatus === 'active' || b.invitationStatus === 'onboarded',
      ).length,
      disabled: base.filter((b) => b.invitationStatus === 'disabled').length,
    };

    const matchesStatus = (business: Business) => {
      if (!status || status === 'all') return true;
      if (status === 'pending') {
        return (
          business.invitationStatus === 'invited' ||
          business.invitationStatus === 'expired'
        );
      }
      if (status === 'activated') {
        return (
          business.invitationStatus === 'active' ||
          business.invitationStatus === 'onboarded'
        );
      }
      return business.invitationStatus === status;
    };
    const filtered = base.filter(matchesStatus);
    const total = filtered.length;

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

  // PATCH /api/businesses/:id (update business)
  http.patch(`${API}/businesses/:id`, async ({ params, request }) => {
    const id = Number(params.id);
    const business = businesses.find((item) => item.id === id);
    if (!business) {
      return HttpResponse.json(
        {
          error: { code: 'NOT_FOUND', message: BUSINESS_MESSAGES.api.notFound },
        },
        { status: 404 },
      );
    }

    const body = (await request.json()) as Partial<{
      name: string;
      email: string | null;
      phone: string | null;
      address: string | null;
      operatingStatus: Business['operatingStatus'];
      isFdi: boolean;
      reportCycleTypeId: number | null;
    }>;

    const updatedBusiness = {
      ...business,
      ...(body.name === undefined ? {} : { name: body.name }),
      ...(body.email === undefined ? {} : { email: body.email }),
      ...(body.phone === undefined ? {} : { phone: body.phone }),
      ...(body.address === undefined ? {} : { address: body.address }),
      ...(body.operatingStatus === undefined
        ? {}
        : { operatingStatus: body.operatingStatus }),
      ...(body.isFdi === undefined ? {} : { isFdi: body.isFdi }),
      ...(body.reportCycleTypeId === undefined
        ? {}
        : { reportCycleTypeId: body.reportCycleTypeId }),
    };
    businesses = businesses.map((item) =>
      item.id === id ? updatedBusiness : item,
    );

    return HttpResponse.json({ data: updatedBusiness });
  }),

  // DELETE /api/businesses/:id (soft-delete business)
  http.delete(`${API}/businesses/:id`, ({ params }) => {
    const id = Number(params.id);
    const business = businesses.find((item) => item.id === id);
    if (!business) {
      return HttpResponse.json(
        {
          error: { code: 'NOT_FOUND', message: BUSINESS_MESSAGES.api.notFound },
        },
        { status: 404 },
      );
    }
    if (
      business.invitationStatus !== 'uninvited' ||
      (businessReportCounts.get(id) ?? 0) > 0
    ) {
      return HttpResponse.json(
        {
          error: {
            code: 'CONFLICT',
            message: BUSINESS_MESSAGES.api.deletionBlocked,
          },
        },
        { status: 409 },
      );
    }

    businesses = businesses.filter((item) => item.id !== id);
    return HttpResponse.json({
      data: { id, deletedAt: new Date().toISOString() },
    });
  }),

  // POST /api/businesses/:id/invitation
  http.post(`${API}/businesses/:id/invitation`, async ({ params, request }) => {
    const id = Number(params.id);
    const text = await request.text();
    const email = text
      ? (JSON.parse(text) as { email?: string }).email
      : undefined;
    const business = businesses.find((b) => b.id === id);

    if (!business) {
      return HttpResponse.json(
        {
          error: {
            code: 'NOT_FOUND',
            message: BUSINESS_MESSAGES.api.notFound,
          },
        },
        { status: 404 },
      );
    }

    if (!email && !business.email) {
      return HttpResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: BUSINESS_MESSAGES.invitationNoEmail,
            details: {
              issues: [
                { path: 'email', message: BUSINESS_MESSAGES.invitationNoEmail },
              ],
            },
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
            ...(email ? { email } : {}),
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

export function setMockBusinessReportCount(
  businessId: number,
  reportCount: number,
) {
  businessReportCounts.set(businessId, reportCount);
}

export function resetBusinessesMockState() {
  businesses = [...mockBusinesses];
  businessReportCounts.clear();
  businessReportCounts.set(4, 1);
}

export const resetMockBusinesses = resetBusinessesMockState;
