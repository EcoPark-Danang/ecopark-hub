import { HttpResponse, http } from 'msw';

import { findMockUserByToken } from '../fixtures/users';

const API = '*/api';

function unauthorized() {
  return HttpResponse.json(
    { error: { code: 'UNAUTHORIZED', message: 'Phiên đăng nhập đã hết hạn.' } },
    { status: 401 },
  );
}

export const portalHandlers = [
  http.get(`${API}/portal/business`, ({ request }) => {
    const token = request.headers.get('Authorization')?.replace('Bearer ', '');
    const user = token ? findMockUserByToken(token) : undefined;

    if (!user || user.role !== 'business' || user.businessId === null) {
      return unauthorized();
    }

    return HttpResponse.json({
      data: {
        id: user.businessId,
        name: user.businessName ?? user.fullName,
        taxCode: user.taxCode ?? '0401234567',
        email: user.email,
        phone: user.phone ?? '0900000000',
        address: 'Khu công nghiệp Hòa Khánh',
        operatingStatus: 'active',
        isFdi: false,
        reportCycleTypeId: 1,
        zone: {
          id: user.zoneIds[0] ?? 1,
          name: user.zoneName ?? 'Khu công nghiệp Hòa Khánh',
        },
        reportCycleType: { id: 1, name: 'Hàng năm' },
        reportCycleTypes: [
          { id: 1, name: 'Hàng năm' },
          { id: 2, name: '6 tháng' },
        ],
        onboardedAt: new Date().toISOString(),
      },
    });
  }),
];
