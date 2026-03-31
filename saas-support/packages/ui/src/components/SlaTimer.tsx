import React, { useEffect, useState } from 'react';

import { formatSlaCountdown } from '@support/utils';
import { slaPercentToThreshold, SLA_THRESHOLD_COLORS } from '@support/utils';

export interface SlaTimerProps {
  dueDateIso: string;
  isBreached?: boolean;
  showProgressBar?: boolean;
  totalDurationMs?: number; // to compute the progress bar
  className?: string;
  compact?: boolean;
}

export function SlaTimer({
  dueDateIso,
  isBreached: propIsBreached,
  showProgressBar = false,
  totalDurationMs,
  className = '',
  compact = false,
}: SlaTimerProps): React.ReactElement {
  const [tick, setTick] = useState(0);

  // Re-render every second
  useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(interval);
  }, []);

  const { display, isBreached, secondsRemaining } = formatSlaCountdown(dueDateIso);
  const actualBreached = propIsBreached ?? isBreached;

  // Compute threshold and color
  let progressPercent = 0;
  let threshold: ReturnType<typeof slaPercentToThreshold> = 'safe';

  if (totalDurationMs && totalDurationMs > 0) {
    const totalSeconds = totalDurationMs / 1000;
    const elapsed = totalSeconds + secondsRemaining < 0 ? totalSeconds : totalSeconds - secondsRemaining;
    progressPercent = Math.min((elapsed / totalSeconds) * 100, 100);
    threshold = slaPercentToThreshold(actualBreached ? -1 : progressPercent);
  } else {
    threshold = actualBreached ? 'breached' : secondsRemaining < 3600 ? 'critical' : secondsRemaining < 14400 ? 'warning' : 'safe';
  }

  const color = SLA_THRESHOLD_COLORS[threshold];

  const thresholdTextClass: Record<typeof threshold, string> = {
    safe: 'text-green-600 dark:text-green-400',
    warning: 'text-amber-600 dark:text-amber-400',
    critical: 'text-red-600 dark:text-red-400',
    breached: 'text-red-700 dark:text-red-300',
  };

  // Suppress lint warning — tick is used to force re-render every second
  void tick;

  return (
    <div className={['flex flex-col gap-1', className].join(' ')}>
      <div className="flex items-center gap-1.5">
        {/* Pulse dot for breached/critical */}
        {(actualBreached || threshold === 'critical') && (
          <span
            aria-hidden="true"
            className="w-2 h-2 rounded-full flex-shrink-0 animate-pulse-dot"
            style={{ backgroundColor: color }}
          />
        )}
        <span
          className={[
            compact ? 'text-xs' : 'text-sm',
            'font-medium tabular-nums',
            thresholdTextClass[threshold],
            actualBreached ? 'animate-pulse' : '',
          ].join(' ')}
          aria-live="polite"
          aria-label={`SLA timer: ${display}`}
        >
          {display}
        </span>
      </div>

      {showProgressBar && (
        <div
          role="progressbar"
          aria-valuenow={Math.round(progressPercent)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="SLA time elapsed"
          className="h-1.5 rounded-full bg-neutral-200 dark:bg-neutral-700 overflow-hidden w-full"
        >
          <div
            className="h-full rounded-full transition-all duration-1000 ease-linear"
            style={{
              width: `${progressPercent}%`,
              backgroundColor: color,
            }}
          />
        </div>
      )}
    </div>
  );
}
