import { HttpResponse, http } from 'msw';

import { findMockBusinessById } from '../fixtures/businesses';
import { findMockUserByToken } from '../fixtures/users';

const API = '*/api';

const period = {
  id: 202,
  name: 'TEST - Kỳ báo cáo 2026',
  cycleType: 'annual' as const,
  startDate: '2026-01-01',
  endDate: '2026-12-31',
  submissionDeadline: '2026-12-31T16:59:59.000Z',
  status: 'open' as const,
  archivedAt: null,
  report: null,
};

function authenticatedBusiness(request: Request) {
  const token = request.headers.get('Authorization')?.replace('Bearer ', '');
  const user = token ? findMockUserByToken(token) : undefined;
  return user?.role === 'business' && user.businessId !== null ? user : null;
}

function unauthorized() {
  return HttpResponse.json(
    { error: { code: 'UNAUTHORIZED', message: 'Phiên đăng nhập đã hết hạn.' } },
    { status: 401 },
  );
}

export const reportsHandlers = [
  http.get(`${API}/reports/setup`, ({ request }) => {
    const user = authenticatedBusiness(request);
    if (!user) return unauthorized();
    const businessId = user.businessId;
    if (businessId === null) return unauthorized();
    const business = findMockBusinessById(businessId);

    return HttpResponse.json({
      data: {
        businesses: [
          {
            id: businessId,
            name: business?.name ?? user.businessName ?? user.fullName,
            taxCode: business?.taxCode ?? user.taxCode ?? '',
          },
        ],
        periods: [period],
      },
    });
  }),

  http.get(`${API}/reports/history`, ({ request }) => {
    const user = authenticatedBusiness(request);
    if (!user) return unauthorized();

    return HttpResponse.json({
      data: {
        items: [],
        counts: {
          all: 0,
          draft: 0,
          under_review: 0,
          approved: 0,
          rejected: 0,
          overdue: 0,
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
  }),

  http.get(`${API}/reports/:reportId`, ({ request, params }) => {
    const user = authenticatedBusiness(request);
    if (!user) return unauthorized();
    const businessId = user.businessId;
    if (businessId === null) return unauthorized();
    const reportId = Number(params.reportId);
    if (!Number.isInteger(reportId) || reportId < 1) {
      return HttpResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Dữ liệu không hợp lệ.',
          },
        },
        { status: 400 },
      );
    }

    return HttpResponse.json({
      data: {
        id: reportId,
        businessId,
        periodId: period.id,
        status: 'draft',
        version: 1,
        currentStep: 'general-production',
        completedSteps: [],
        progress: {
          'general-production': {
            status: 'draft',
            completedAt: null,
            completedById: null,
          },
          'environment-eco-industrial': {
            status: 'draft',
            completedAt: null,
            completedById: null,
          },
          'wastewater-reuse': {
            status: 'draft',
            completedAt: null,
            completedById: null,
          },
          'solid-waste': {
            status: 'draft',
            completedAt: null,
            completedById: null,
          },
          'byproduct-exchange': {
            status: 'draft',
            completedAt: null,
            completedById: null,
          },
          emissions: {
            status: 'draft',
            completedAt: null,
            completedById: null,
          },
        },
        sections: {
          'general-production': null,
          'environment-eco-industrial': null,
          'wastewater-reuse': null,
          'solid-waste': null,
          'byproduct-exchange': null,
          emissions: null,
        },
      },
    });
  }),

  http.post(`${API}/reports/drafts`, async ({ request }) => {
    const user = authenticatedBusiness(request);
    if (!user) return unauthorized();
    const businessId = user.businessId;
    if (businessId === null) return unauthorized();

    const body = (await request.json()) as {
      businessId?: unknown;
      periodId?: unknown;
    };
    if (body.businessId !== undefined && body.businessId !== businessId) {
      return HttpResponse.json(
        {
          error: {
            code: 'REPORT_BUSINESS_CONTEXT_MISMATCH',
            message: 'Ngữ cảnh doanh nghiệp của báo cáo đã thay đổi.',
          },
        },
        { status: 409 },
      );
    }

    return HttpResponse.json(
      {
        data: {
          id: 500 + businessId,
          status: 'draft',
          version: 1,
          currentStep: 'general-production',
          completedSteps: [],
        },
      },
      { status: 201 },
    );
  }),
];
