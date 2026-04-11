import React from 'react';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
    icon?: React.ReactNode;
  };
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES = {
  sm: { wrapper: 'py-8', icon: 'w-10 h-10', title: 'text-sm', desc: 'text-xs', iconWrapper: 'w-14 h-14' },
  md: { wrapper: 'py-12', icon: 'w-12 h-12', title: 'text-base', desc: 'text-sm', iconWrapper: 'w-16 h-16' },
  lg: { wrapper: 'py-16', icon: 'w-16 h-16', title: 'text-lg', desc: 'text-sm', iconWrapper: 'w-20 h-20' },
};

const DefaultIcon = (): React.ReactElement => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" className="w-full h-full">
    <path strokeLinecap="round" strokeLinejoin="round" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
  </svg>
);

export function EmptyState({
  icon,
  title,
  description,
  action,
  secondaryAction,
  className = '',
  size = 'md',
}: EmptyStateProps): React.ReactElement {
  const sizes = SIZE_CLASSES[size];

  return (
    <div
      className={[
        'flex flex-col items-center justify-center text-center',
        sizes.wrapper,
        className,
      ].join(' ')}
      aria-label={title}
    >
      {/* Icon */}
      <div
        className={[
          'rounded-2xl flex items-center justify-center mb-4',
          'bg-neutral-100 dark:bg-neutral-800',
          'text-neutral-400 dark:text-neutral-500',
          sizes.iconWrapper,
        ].join(' ')}
        aria-hidden="true"
      >
        <div className={sizes.icon}>
          {icon ?? <DefaultIcon />}
        </div>
      </div>

      {/* Text */}
      <h3
        className={[
          'font-semibold text-neutral-700 dark:text-neutral-200',
          sizes.title,
        ].join(' ')}
      >
        {title}
      </h3>
      {description && (
        <p
          className={[
            'mt-1.5 text-neutral-500 dark:text-neutral-400 max-w-sm',
            sizes.desc,
          ].join(' ')}
        >
          {description}
        </p>
      )}

      {/* Actions */}
      {(action || secondaryAction) && (
        <div className="mt-6 flex items-center justify-center gap-3 flex-wrap">
          {action && (
            <button
              type="button"
              onClick={action.onClick}
              className={[
                'inline-flex items-center gap-2 px-4 py-2 rounded-lg',
                'bg-primary-600 hover:bg-primary-700 active:bg-primary-800',
                'dark:bg-primary-500 dark:hover:bg-primary-600',
                'text-white font-medium text-sm',
                'transition-colors duration-150',
                'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2',
              ].join(' ')}
            >
              {action.icon && <span aria-hidden="true">{action.icon}</span>}
              {action.label}
            </button>
          )}
          {secondaryAction && (
            <button
              type="button"
              onClick={secondaryAction.onClick}
              className={[
                'inline-flex items-center gap-2 px-4 py-2 rounded-lg',
                'text-neutral-600 dark:text-neutral-300 font-medium text-sm',
                'hover:text-neutral-900 dark:hover:text-white',
                'transition-colors duration-150',
                'focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 focus-visible:ring-offset-2',
              ].join(' ')}
            >
              {secondaryAction.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
