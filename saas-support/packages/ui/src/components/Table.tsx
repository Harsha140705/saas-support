import React, { useState, useCallback } from 'react';

import { Skeleton } from './Skeleton';
import type { SortConfig } from '@support/types';

export interface TableColumn<T> {
  key: string;
  header: string;
  accessor: (row: T) => React.ReactNode;
  sortable?: boolean;
  width?: string;
  align?: 'left' | 'center' | 'right';
  hideOnMobile?: boolean;
}

export interface TableProps<T> {
  columns: TableColumn<T>[];
  data: T[];
  keyExtractor: (row: T) => string;
  isLoading?: boolean;
  skeletonRows?: number;
  onRowClick?: (row: T) => void;
  selectedIds?: Set<string>;
  onSelectRow?: (id: string, selected: boolean) => void;
  onSelectAll?: (selected: boolean) => void;
  sortConfig?: SortConfig;
  onSort?: (field: string, direction: 'asc' | 'desc') => void;
  emptyMessage?: string;
  stickyHeader?: boolean;
  className?: string;
}

export function Table<T>({
  columns,
  data,
  keyExtractor,
  isLoading = false,
  skeletonRows = 5,
  onRowClick,
  selectedIds,
  onSelectRow,
  onSelectAll,
  sortConfig,
  onSort,
  emptyMessage = 'No data found',
  stickyHeader = false,
  className = '',
}: TableProps<T>): React.ReactElement {
  const hasSelection = Boolean(onSelectRow);
  const allSelected = hasSelection && data.length > 0 && data.every((row) => selectedIds?.has(keyExtractor(row)));
  const someSelected = hasSelection && !allSelected && data.some((row) => selectedIds?.has(keyExtractor(row)));

  const handleSort = useCallback(
    (field: string): void => {
      if (!onSort) {
        return;
      }
      const newDirection =
        sortConfig?.field === field && sortConfig.direction === 'asc' ? 'desc' : 'asc';
      onSort(field, newDirection);
    },
    [onSort, sortConfig],
  );

  const SortIcon = ({ field }: { field: string }): React.ReactElement => {
    const isActive = sortConfig?.field === field;
    const isAsc = isActive && sortConfig?.direction === 'asc';
    return (
      <svg
        aria-hidden="true"
        xmlns="http://www.w3.org/2000/svg"
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={isActive ? 'opacity-100' : 'opacity-30'}
      >
        {isAsc ? (
          <path d="M12 19V5M5 12l7-7 7 7" />
        ) : (
          <path d="M12 5v14M5 12l7 7 7-7" />
        )}
      </svg>
    );
  };

  return (
    <div className={['w-full overflow-auto rounded-xl border border-neutral-200 dark:border-neutral-700', className].join(' ')}>
      <table className="min-w-full divide-y divide-neutral-200 dark:divide-neutral-700">
        <thead
          className={[
            'bg-neutral-50 dark:bg-neutral-800/50',
            stickyHeader ? 'sticky top-0 z-10' : '',
          ].join(' ')}
        >
          <tr>
            {hasSelection && (
              <th scope="col" className="w-10 px-4 py-3">
                <input
                  type="checkbox"
                  checked={allSelected}
                  ref={(el) => {
                    if (el) {
                      el.indeterminate = someSelected;
                    }
                  }}
                  onChange={(e) => onSelectAll?.(e.target.checked)}
                  aria-label={allSelected ? 'Deselect all rows' : 'Select all rows'}
                  className="rounded border-neutral-300 dark:border-neutral-600 text-primary-600 focus:ring-primary-500 cursor-pointer"
                />
              </th>
            )}
            {columns.map((col) => (
              <th
                key={col.key}
                scope="col"
                className={[
                  'px-4 py-3 text-xs font-semibold uppercase tracking-wider',
                  'text-neutral-500 dark:text-neutral-400',
                  col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left',
                  col.sortable ? 'cursor-pointer select-none hover:text-neutral-700 dark:hover:text-neutral-200' : '',
                  col.hideOnMobile ? 'hidden md:table-cell' : '',
                  col.width ? col.width : '',
                ].join(' ')}
                onClick={col.sortable ? () => handleSort(col.key) : undefined}
                aria-sort={
                  col.sortable && sortConfig?.field === col.key
                    ? sortConfig.direction === 'asc'
                      ? 'ascending'
                      : 'descending'
                    : undefined
                }
              >
                <span className="inline-flex items-center gap-1">
                  {col.header}
                  {col.sortable && <SortIcon field={col.key} />}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800 bg-white dark:bg-neutral-900">
          {isLoading
            ? Array.from({ length: skeletonRows }).map((_, i) => (
                <tr key={`skeleton-${i}`}>
                  {hasSelection && (
                    <td className="px-4 py-3">
                      <Skeleton className="h-4 w-4 rounded" />
                    </td>
                  )}
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={col.hideOnMobile ? 'hidden md:table-cell px-4 py-3' : 'px-4 py-3'}
                    >
                      <Skeleton className="h-4 rounded" style={{ width: `${60 + Math.random() * 30}%` }} />
                    </td>
                  ))}
                </tr>
              ))
            : data.length === 0
              ? (
                <tr>
                  <td
                    colSpan={columns.length + (hasSelection ? 1 : 0)}
                    className="px-4 py-12 text-center text-sm text-neutral-500 dark:text-neutral-400"
                  >
                    {emptyMessage}
                  </td>
                </tr>
              )
              : data.map((row) => {
                  const id = keyExtractor(row);
                  const isSelected = selectedIds?.has(id) ?? false;
                  return (
                    <tr
                      key={id}
                      onClick={onRowClick ? () => onRowClick(row) : undefined}
                      className={[
                        'transition-colors duration-100',
                        onRowClick ? 'cursor-pointer' : '',
                        isSelected
                          ? 'bg-primary-50 dark:bg-primary-900/10'
                          : 'hover:bg-neutral-50 dark:hover:bg-neutral-800/50',
                      ].join(' ')}
                    >
                      {hasSelection && (
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) => {
                              e.stopPropagation();
                              onSelectRow?.(id, e.target.checked);
                            }}
                            onClick={(e) => e.stopPropagation()}
                            aria-label={`Select row ${id}`}
                            className="rounded border-neutral-300 dark:border-neutral-600 text-primary-600 focus:ring-primary-500 cursor-pointer"
                          />
                        </td>
                      )}
                      {columns.map((col) => (
                        <td
                          key={col.key}
                          className={[
                            'px-4 py-3 text-sm text-neutral-700 dark:text-neutral-300',
                            col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left',
                            col.hideOnMobile ? 'hidden md:table-cell' : '',
                          ].join(' ')}
                        >
                          {col.accessor(row)}
                        </td>
                      ))}
                    </tr>
                  );
                })}
        </tbody>
      </table>
    </div>
  );
}
