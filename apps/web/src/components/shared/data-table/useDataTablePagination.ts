'use client';

import { useCallback, useEffect, useState } from 'react';

type UseDataTablePaginationOptions = {
  defaultPage?: number;
  defaultLimit?: number;
  syncWithUrl?: boolean;
  onPaginationChange?: (params: { page: number; limit: number }) => void;
};

type PaginationState = {
  page: number;
  limit: number;
};

function readUrlPagination(): PaginationState | null {
  if (typeof window === 'undefined') return null;

  const params = new URLSearchParams(window.location.search);
  const pageParam = params.get('page');
  const limitParam = params.get('limit');

  if (pageParam === null && limitParam === null) {
    return null;
  }

  const rawPage = pageParam === null ? Number.NaN : Number(pageParam);
  const rawLimit = limitParam === null ? Number.NaN : Number(limitParam);

  return {
    page: Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1,
    limit: Number.isFinite(rawLimit) && rawLimit >= 1 ? rawLimit : 20,
  };
}

export function useDataTablePagination(
  options: UseDataTablePaginationOptions = {},
) {
  const {
    defaultPage = 1,
    defaultLimit = 20,
    syncWithUrl = false,
    onPaginationChange,
  } = options;

  const [state, setState] = useState<PaginationState>({
    page: defaultPage,
    limit: defaultLimit,
  });
  const { page, limit } = state;

  const setPage = useCallback(
    (nextPage: number) => {
      const safePage = Math.max(1, nextPage);
      setState((previous) => ({ ...previous, page: safePage }));
      onPaginationChange?.({ page: safePage, limit });
    },
    [limit, onPaginationChange],
  );

  const setLimit = useCallback(
    (nextLimit: number) => {
      const safeLimit = Math.max(1, nextLimit);
      setState({ page: 1, limit: safeLimit });
      onPaginationChange?.({ page: 1, limit: safeLimit });
    },
    [onPaginationChange],
  );

  const resetPage = useCallback(() => {
    setState((previous) => ({ ...previous, page: 1 }));
    onPaginationChange?.({ page: 1, limit });
  }, [limit, onPaginationChange]);

  useEffect(() => {
    if (!syncWithUrl) return;

    const fromUrl = readUrlPagination();
    if (!fromUrl) return;

    // eslint-disable-next-line react-hooks/set-state-in-effect -- URL is an external source of truth.
    setState(fromUrl);
  }, [syncWithUrl]);

  useEffect(() => {
    if (!syncWithUrl || typeof window === 'undefined') return;

    const params = new URLSearchParams(window.location.search);
    params.set('page', String(page));
    params.set('limit', String(limit));
    const nextUrl = `${window.location.pathname}?${params.toString()}${window.location.hash}`;

    window.history.replaceState(window.history.state, '', nextUrl);
  }, [page, limit, syncWithUrl]);

  useEffect(() => {
    if (!syncWithUrl) return;

    const handlePopState = () => {
      const fromUrl = readUrlPagination();
      if (!fromUrl) return;
      setState(fromUrl);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [syncWithUrl]);

  return {
    page,
    limit,
    offset: (page - 1) * limit,
    setPage,
    setLimit,
    resetPage,
  };
}
