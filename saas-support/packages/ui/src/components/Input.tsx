import React from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  leftAddon?: React.ReactNode;
  rightAddon?: React.ReactNode;
  inputSize?: 'sm' | 'md' | 'lg';
}

const INPUT_SIZE_CLASSES = {
  sm: 'h-8 text-sm px-3',
  md: 'h-9 text-sm px-3',
  lg: 'h-11 text-base px-4',
};

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      hint,
      error,
      leftAddon,
      rightAddon,
      inputSize = 'md',
      className = '',
      id,
      required,
      ...props
    },
    ref,
  ) => {
    const inputId = id ?? `input-${Math.random().toString(36).slice(2)}`;
    const hintId = `${inputId}-hint`;
    const errorId = `${inputId}-error`;

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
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
        <div className="relative flex">
          {leftAddon && (
            <div className="flex items-center pl-3 pointer-events-none text-neutral-400 dark:text-neutral-500 absolute inset-y-0 left-0 z-10">
              {leftAddon}
            </div>
          )}
          <input
            ref={ref}
            id={inputId}
            required={required}
            aria-required={required}
            aria-invalid={error ? 'true' : 'false'}
            aria-describedby={
              [hint ? hintId : '', error ? errorId : ''].filter(Boolean).join(' ') || undefined
            }
            className={[
              'w-full rounded-lg border transition-colors duration-150',
              'bg-white dark:bg-neutral-800',
              'text-neutral-900 dark:text-white',
              'placeholder:text-neutral-400 dark:placeholder:text-neutral-500',
              'focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent',
              'disabled:cursor-not-allowed disabled:bg-neutral-50 dark:disabled:bg-neutral-900 disabled:text-neutral-400',
              error
                ? 'border-danger-400 dark:border-danger-500 focus:ring-danger-400'
                : 'border-neutral-300 dark:border-neutral-600',
              leftAddon ? 'pl-10' : '',
              rightAddon ? 'pr-10' : '',
              INPUT_SIZE_CLASSES[inputSize],
              className,
            ].join(' ')}
            {...props}
          />
          {rightAddon && (
            <div className="flex items-center pr-3 pointer-events-none text-neutral-400 dark:text-neutral-500 absolute inset-y-0 right-0 z-10">
              {rightAddon}
            </div>
          )}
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

Input.displayName = 'Input';
