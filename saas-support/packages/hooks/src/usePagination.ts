import { useState, useCallback } from 'react';

export interface PaginationState {
  page: number;
  pageSize: number;
}

export interface UsePaginationOptions {
  initialPage?: number;
  initialPageSize?: number;
  totalItems?: number;
}

export interface UsePaginationReturn extends PaginationState {
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
  goToPage: (page: number) => void;
  nextPage: () => void;
  prevPage: () => void;
  setPageSize: (size: number) => void;
  reset: () => void;
  pageStart: number;
  pageEnd: number;
}

/**
 * usePagination — manages pagination state with derived helpers.
 */
export function usePagination({
  initialPage = 1,
  initialPageSize = 25,
  totalItems = 0,
}: UsePaginationOptions = {}): UsePaginationReturn {
  const [page, setPage] = useState(initialPage);
  const [pageSize, setPageSizeState] = useState(initialPageSize);

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const hasNextPage = page < totalPages;
  const hasPrevPage = page > 1;

  const goToPage = useCallback(
    (newPage: number): void => {
      const clamped = Math.max(1, Math.min(newPage, totalPages));
      setPage(clamped);
    },
    [totalPages],
  );

  const nextPage = useCallback((): void => {
    setPage((prev) => Math.min(prev + 1, totalPages));
  }, [totalPages]);

  const prevPage = useCallback((): void => {
    setPage((prev) => Math.max(prev - 1, 1));
  }, []);

  const setPageSize = useCallback((size: number): void => {
    setPageSizeState(size);
    setPage(1); // Reset to first page on size change
  }, []);

  const reset = useCallback((): void => {
    setPage(initialPage);
    setPageSizeState(initialPageSize);
  }, [initialPage, initialPageSize]);

  const pageStart = Math.min((page - 1) * pageSize + 1, totalItems);
  const pageEnd = Math.min(page * pageSize, totalItems);

  return {
    page,
    pageSize,
    totalPages,
    hasNextPage,
    hasPrevPage,
    goToPage,
    nextPage,
    prevPage,
    setPageSize,
    reset,
    pageStart,
    pageEnd,
  };
}
