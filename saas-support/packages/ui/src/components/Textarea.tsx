import React from 'react';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
  showCharCount?: boolean;
  maxLength?: number;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      label,
      hint,
      error,
      showCharCount = false,
      maxLength,
      className = '',
      id,
      required,
      value,
      onChange,
      ...props
    },
    ref,
  ) => {
    const textareaId = id ?? `textarea-${Math.random().toString(36).slice(2)}`;
    const hintId = `${textareaId}-hint`;
    const errorId = `${textareaId}-error`;
    const charCountId = `${textareaId}-count`;

    const charCount = typeof value === 'string' ? value.length : 0;
    const isOverLimit = maxLength !== undefined && charCount > maxLength;

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={textareaId}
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
        <textarea
          ref={ref}
          id={textareaId}
          required={required}
          aria-required={required}
          aria-invalid={error || isOverLimit ? 'true' : 'false'}
          aria-describedby={
            [hint ? hintId : '', error ? errorId : '', showCharCount ? charCountId : '']
              .filter(Boolean)
              .join(' ') || undefined
          }
          maxLength={maxLength}
          value={value}
          onChange={onChange}
          className={[
            'w-full rounded-lg border transition-colors duration-150 resize-y',
            'bg-white dark:bg-neutral-800',
            'text-neutral-900 dark:text-white',
            'placeholder:text-neutral-400 dark:placeholder:text-neutral-500',
            'text-sm px-3 py-2.5',
            'focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent',
            'disabled:cursor-not-allowed disabled:bg-neutral-50 dark:disabled:bg-neutral-900 disabled:text-neutral-400',
            error || isOverLimit
              ? 'border-danger-400 dark:border-danger-500 focus:ring-danger-400'
              : 'border-neutral-300 dark:border-neutral-600',
            className,
          ].join(' ')}
          {...props}
        />
        <div className="flex items-start justify-between mt-1.5 gap-2">
          <div>
            {hint && !error && (
              <p id={hintId} className="text-xs text-neutral-500 dark:text-neutral-400">
                {hint}
              </p>
            )}
            {error && (
              <p id={errorId} role="alert" className="text-xs text-danger-600 dark:text-danger-400">
                {error}
              </p>
            )}
          </div>
          {showCharCount && maxLength && (
            <p
              id={charCountId}
              aria-live="polite"
              className={[
                'text-xs flex-shrink-0',
                isOverLimit
                  ? 'text-danger-600 dark:text-danger-400 font-semibold'
                  : charCount > maxLength * 0.8
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-neutral-400 dark:text-neutral-500',
              ].join(' ')}
            >
              {charCount}/{maxLength}
            </p>
          )}
        </div>
      </div>
    );
  },
);

Textarea.displayName = 'Textarea';
