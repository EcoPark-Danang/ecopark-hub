export type OffsetPaginationMeta = {
  type: 'offset';
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type CursorPaginationMeta = {
  type: 'cursor';
  limit: number;
  nextCursor: string | null;
  hasNext: boolean;
};

export type PaginationMeta = OffsetPaginationMeta | CursorPaginationMeta;

export type PaginationParams = {
  page?: number;
  limit?: number;
};

export type PaginatedResult<T> = {
  items: T[];
  total: number;
  pagination?: OffsetPaginationMeta;
};

export type PaginationState = {
  page: number;
  limit: number;
};
