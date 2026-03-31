import React, { Component } from 'react';

import type { ErrorInfo } from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  onError?: (error: Error, info: ErrorInfo) => void;
  resetKey?: string | number;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { hasError: true, error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    this.setState({ errorInfo: info });
    this.props.onError?.(error, info);
    // Log to monitoring (Sentry, etc.)
    console.error('[ErrorBoundary] Caught error:', error, info);
  }

  override componentDidUpdate(prevProps: ErrorBoundaryProps): void {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false, error: null, errorInfo: null });
    }
  }

  handleReset = (): void => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  override render(): React.ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div
          role="alert"
          aria-live="assertive"
          className={[
            'flex flex-col items-center justify-center gap-4 p-8 text-center',
            'rounded-2xl border border-danger-200 dark:border-danger-800',
            'bg-danger-50 dark:bg-danger-900/10',
            'min-h-[200px]',
          ].join(' ')}
        >
          <div className="w-14 h-14 rounded-xl bg-danger-100 dark:bg-danger-900/30 flex items-center justify-center text-danger-500" aria-hidden="true">
            <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
          </div>

          <div>
            <h2 className="text-base font-semibold text-danger-700 dark:text-danger-300">
              Something went wrong
            </h2>
            <p className="mt-1 text-sm text-danger-600 dark:text-danger-400 max-w-sm">
              {this.state.error?.message ?? 'An unexpected error occurred. Please try again.'}
            </p>
          </div>

          {process.env.NODE_ENV === 'development' && this.state.errorInfo && (
            <details className="w-full max-w-lg text-left">
              <summary className="cursor-pointer text-xs text-danger-500 hover:text-danger-700 font-mono mb-2">
                Error stack (dev only)
              </summary>
              <pre className="text-xs bg-danger-100 dark:bg-danger-900/30 rounded-lg p-3 overflow-auto max-h-48 text-danger-700 dark:text-danger-300 whitespace-pre-wrap">
                {this.state.error?.stack}
                {'\n\n'}
                Component Stack:{this.state.errorInfo.componentStack}
              </pre>
            </details>
          )}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={this.handleReset}
              className={[
                'px-4 py-2 rounded-lg text-sm font-medium',
                'bg-danger-100 text-danger-700 hover:bg-danger-200',
                'dark:bg-danger-900/30 dark:text-danger-300 dark:hover:bg-danger-900/50',
                'focus:outline-none focus-visible:ring-2 focus-visible:ring-danger-400 focus-visible:ring-offset-2',
                'transition-colors',
              ].join(' ')}
            >
              Try again
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className={[
                'px-4 py-2 rounded-lg text-sm font-medium',
                'bg-white border border-danger-200 text-danger-700 hover:bg-danger-50',
                'dark:bg-neutral-900 dark:border-danger-700 dark:text-danger-300',
                'focus:outline-none focus-visible:ring-2 focus-visible:ring-danger-400 focus-visible:ring-offset-2',
                'transition-colors',
              ].join(' ')}
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
