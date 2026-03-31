import React from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success' | 'outline';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: [
    'bg-primary-600 text-white shadow-sm',
    'hover:bg-primary-700 focus-visible:ring-primary-500',
    'dark:bg-primary-500 dark:hover:bg-primary-600',
    'disabled:bg-primary-300 dark:disabled:bg-primary-800',
  ].join(' '),
  secondary: [
    'bg-neutral-100 text-neutral-700 shadow-sm',
    'hover:bg-neutral-200 focus-visible:ring-neutral-400',
    'dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700',
    'disabled:bg-neutral-50 dark:disabled:bg-neutral-900',
  ].join(' '),
  ghost: [
    'bg-transparent text-neutral-600',
    'hover:bg-neutral-100 focus-visible:ring-neutral-400',
    'dark:text-neutral-300 dark:hover:bg-neutral-800',
    'disabled:text-neutral-300',
  ].join(' '),
  danger: [
    'bg-danger-600 text-white shadow-sm',
    'hover:bg-danger-700 focus-visible:ring-danger-500',
    'dark:bg-danger-500 dark:hover:bg-danger-600',
    'disabled:bg-danger-300',
  ].join(' '),
  success: [
    'bg-success-600 text-white shadow-sm',
    'hover:bg-success-700 focus-visible:ring-success-500',
    'dark:bg-success-500 dark:hover:bg-success-600',
    'disabled:bg-success-300',
  ].join(' '),
  outline: [
    'border border-neutral-300 bg-transparent text-neutral-700',
    'hover:bg-neutral-50 focus-visible:ring-neutral-400',
    'dark:border-neutral-600 dark:text-neutral-200 dark:hover:bg-neutral-800',
    'disabled:border-neutral-200 dark:disabled:border-neutral-700',
  ].join(' '),
};

const sizeClasses: Record<ButtonSize, string> = {
  xs: 'h-7 px-2.5 text-xs rounded-md gap-1',
  sm: 'h-8 px-3 text-sm rounded-lg gap-1.5',
  md: 'h-9 px-4 text-sm rounded-lg gap-2',
  lg: 'h-11 px-6 text-base rounded-xl gap-2',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      isLoading = false,
      leftIcon,
      rightIcon,
      fullWidth = false,
      children,
      className = '',
      disabled,
      ...props
    },
    ref,
  ) => {
    const isDisabled = disabled || isLoading;

    return (
      <button
        ref={ref}
        disabled={isDisabled}
        aria-disabled={isDisabled}
        aria-busy={isLoading}
        className={[
          'inline-flex items-center justify-center font-medium',
          'transition-all duration-150 ease-in-out',
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
          'focus-visible:ring-offset-white dark:focus-visible:ring-offset-neutral-900',
          'disabled:cursor-not-allowed disabled:opacity-50',
          'select-none whitespace-nowrap',
          variantClasses[variant],
          sizeClasses[size],
          fullWidth ? 'w-full' : '',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...props}
      >
        {isLoading ? (
          <svg
            className="animate-spin"
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            width={size === 'lg' ? 20 : 16}
            height={size === 'lg' ? 20 : 16}
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
            />
          </svg>
        ) : (
          leftIcon && <span aria-hidden="true">{leftIcon}</span>
        )}
        {children && <span>{children}</span>}
        {!isLoading && rightIcon && <span aria-hidden="true">{rightIcon}</span>}
      </button>
    );
  },
);

Button.displayName = 'Button';
