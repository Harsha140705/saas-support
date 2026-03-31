import React from 'react';

export interface SkeletonProps {
  className?: string;
  style?: React.CSSProperties;
  rounded?: boolean;
  circle?: boolean;
}

export function Skeleton({ className = '', style, rounded = false, circle = false }: SkeletonProps): React.ReactElement {
  return (
    <span
      aria-hidden="true"
      role="presentation"
      className={[
        'block animate-pulse',
        'bg-gradient-to-r from-neutral-200 via-neutral-100 to-neutral-200',
        'dark:from-neutral-700 dark:via-neutral-600 dark:to-neutral-700',
        'bg-[length:200%_100%] animate-shimmer',
        circle ? 'rounded-full' : rounded ? 'rounded-lg' : 'rounded',
        className,
      ].join(' ')}
      style={style}
    />
  );
}

// ─── Skeleton presets ─────────────────────────────────────────────────────────

export function SkeletonText({ lines = 3, className = '' }: { lines?: number; className?: string }): React.ReactElement {
  const widths = ['100%', '85%', '70%', '90%', '60%'];
  return (
    <div className={['space-y-2', className].join(' ')} aria-hidden="true" role="presentation">
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          className="h-4"
          style={{ width: widths[i % widths.length] }}
        />
      ))}
    </div>
  );
}

export function SkeletonAvatar({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }): React.ReactElement {
  const sizeClasses = { sm: 'w-8 h-8', md: 'w-10 h-10', lg: 'w-12 h-12' };
  return <Skeleton circle className={sizeClasses[size]} />;
}

export function SkeletonCard({ className = '' }: { className?: string }): React.ReactElement {
  return (
    <div
      aria-hidden="true"
      role="presentation"
      className={['rounded-xl border border-neutral-200 dark:border-neutral-700 p-4 space-y-3', className].join(' ')}
    >
      <div className="flex items-center gap-3">
        <SkeletonAvatar />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      </div>
      <SkeletonText lines={3} />
    </div>
  );
}
