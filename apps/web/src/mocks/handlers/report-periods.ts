import { HttpResponse, http } from 'msw';

const API = '*/api';

const reportCycleTypes = [
  { id: 1, code: 'monthly', name: 'Hàng tháng', monthCount: 1 },
  { id: 2, code: 'bimonthly', name: '2 tháng/lần', monthCount: 2 },
  { id: 3, code: 'quarterly', name: 'Hàng quý', monthCount: 3 },
  { id: 4, code: 'every_4_months', name: '4 tháng/lần', monthCount: 4 },
  { id: 5, code: 'biannual', name: '6 tháng/lần', monthCount: 6 },
  { id: 6, code: 'annual', name: 'Hàng năm', monthCount: 12 },
  { id: 7, code: 'supplementary', name: 'Bổ sung', monthCount: null },
] as const;

export const reportPeriodsHandlers = [
  http.get(`${API}/report-periods/cycle-types`, () =>
    HttpResponse.json({ data: reportCycleTypes }),
  ),
];
