import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  deleteReportPeriod,
  fetchReportPeriods,
  generateReportPeriods,
} from './report-periods.api';

const pagination = {
  type: 'offset',
  page: 2,
  limit: 20,
  total: 0,
  totalPages: 0,
};

describe('report periods API client', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('builds the list query string from params', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: [], meta: { pagination } }), {
        status: 200,
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await fetchReportPeriods({
      status: 'open',
      year: 2026,
      page: 2,
    });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/report-periods?status=open&year=2026&page=2',
      expect.objectContaining({ method: 'GET' }),
    );
    expect(result).toEqual({ items: [], pagination });
  });

  it('resolves undefined for a 204 delete', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(deleteReportPeriod(5)).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/report-periods/5',
      expect.objectContaining({ method: 'DELETE' }),
    );
  });

  it('posts the generate request', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: { created: [], planned: [] } }), {
        status: 200,
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(
      generateReportPeriods({
        year: 2026,
        cycleTypes: ['quarterly'],
        skipExisting: true,
        dryRun: true,
      }),
    ).resolves.toEqual({ created: [], planned: [] });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/report-periods/generate',
      expect.objectContaining({ method: 'POST' }),
    );
  });
});
