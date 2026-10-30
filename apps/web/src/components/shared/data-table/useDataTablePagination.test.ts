import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useDataTablePagination } from './useDataTablePagination';

describe('useDataTablePagination', () => {
  it('initializes with default page 1 and limit 20', () => {
    const { result } = renderHook(() => useDataTablePagination());

    expect(result.current.page).toBe(1);
    expect(result.current.limit).toBe(20);
    expect(result.current.offset).toBe(0);
  });

  it('updates page and calculates offset properly', () => {
    const { result } = renderHook(() =>
      useDataTablePagination({ defaultPage: 1, defaultLimit: 10 }),
    );

    act(() => {
      result.current.setPage(3);
    });

    expect(result.current.page).toBe(3);
    expect(result.current.offset).toBe(20);
  });

  it('resets page to 1 when limit is changed', () => {
    const { result } = renderHook(() =>
      useDataTablePagination({ defaultPage: 4, defaultLimit: 10 }),
    );

    act(() => {
      result.current.setLimit(50);
    });

    expect(result.current.page).toBe(1);
    expect(result.current.limit).toBe(50);
    expect(result.current.offset).toBe(0);
  });

  it('resets page to 1 when resetPage is called', () => {
    const { result } = renderHook(() =>
      useDataTablePagination({ defaultPage: 5, defaultLimit: 20 }),
    );

    act(() => {
      result.current.resetPage();
    });

    expect(result.current.page).toBe(1);
  });

  it('notifies onPaginationChange callback when state changes', () => {
    const handlePaginationChange = vi.fn();
    const { result } = renderHook(() =>
      useDataTablePagination({
        defaultPage: 1,
        defaultLimit: 20,
        onPaginationChange: handlePaginationChange,
      }),
    );

    act(() => {
      result.current.setPage(2);
    });

    expect(handlePaginationChange).toHaveBeenCalledWith({
      page: 2,
      limit: 20,
    });
  });

  it('reads page and limit from the URL and writes updates back when syncWithUrl is enabled', async () => {
    window.history.replaceState(
      null,
      '',
      '/quan-tri/doanh-nghiep?page=3&limit=50',
    );

    const { result } = renderHook(() =>
      useDataTablePagination({ syncWithUrl: true }),
    );

    await waitFor(() => {
      expect(result.current.page).toBe(3);
      expect(result.current.limit).toBe(50);
    });

    act(() => {
      result.current.setPage(4);
    });

    await waitFor(() => {
      expect(window.location.search).toContain('page=4');
      expect(window.location.search).toContain('limit=50');
    });

    window.history.replaceState(null, '', '/');
  });
});
