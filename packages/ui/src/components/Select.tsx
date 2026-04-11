import React from 'react';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  label?: string;
  hint?: string;
  error?: string;
  options: SelectOption[];
  placeholder?: string;
  selectSize?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES = {
  sm: 'h-8 text-sm pl-3 pr-9',
  md: 'h-9 text-sm pl-3 pr-9',
  lg: 'h-11 text-base pl-4 pr-10',
};

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      label,
      hint,
      error,
      options,
      placeholder,
      selectSize = 'md',
      className = '',
      id,
      required,
      ...props
    },
    ref,
  ) => {
    const selectId = id ?? `select-${Math.random().toString(36).slice(2)}`;
    const hintId = `${selectId}-hint`;
    const errorId = `${selectId}-error`;

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={selectId}
            className="block text-sm font-medium text-neutral-700 dark:text-neutral-200 mb-1.5"
          >
            {label}
            {required && (
              <span className="ml-1 text-danger-500" aria-hidden="true">
                *
              </span>
            )}
          </label>
        )}
        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            required={required}
            aria-required={required}
            aria-invalid={error ? 'true' : 'false'}
            aria-describedby={
              [hint ? hintId : '', error ? errorId : ''].filter(Boolean).join(' ') || undefined
            }
            className={[
              'w-full rounded-lg border appearance-none transition-colors duration-150',
              'bg-white dark:bg-neutral-800',
              'text-neutral-900 dark:text-white',
              'focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent',
              'disabled:cursor-not-allowed disabled:bg-neutral-50 dark:disabled:bg-neutral-900 disabled:text-neutral-400',
              error
                ? 'border-danger-400 dark:border-danger-500 focus:ring-danger-400'
                : 'border-neutral-300 dark:border-neutral-600',
              SIZE_CLASSES[selectSize],
              className,
            ].join(' ')}
            {...props}
          >
            {placeholder && (
              <option value="" disabled>
                {placeholder}
              </option>
            )}
            {options.map((opt) => (
              <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                {opt.label}
              </option>
            ))}
          </select>
          {/* Custom chevron icon */}
          <div
            className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-neutral-400 dark:text-neutral-500"
            aria-hidden="true"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </div>
        </div>
        {hint && !error && (
          <p id={hintId} className="mt-1.5 text-xs text-neutral-500 dark:text-neutral-400">
            {hint}
          </p>
        )}
        {error && (
          <p id={errorId} role="alert" className="mt-1.5 text-xs text-danger-600 dark:text-danger-400">
            {error}
          </p>
        )}
      </div>
    );
  },
);

Select.displayName = 'Select';
