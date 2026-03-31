import { useMemo, useState } from 'react';
import { clsx } from 'clsx';
import type { PeakHour } from '../api/analyticsApi';
import { Card } from '../components/shared';

const DAYS  = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const HOURS = Array.from({ length: 24 }, (_, i) => {
  const h = i % 12 || 12;
  return `${h}${i < 12 ? 'a' : 'p'}`;
});

function intensityColor(intensity: number): string {
  if (intensity === 0)    return '#1a1a2e';
  if (intensity < 0.2)   return '#1e1a3f';
  if (intensity < 0.4)   return '#2d1f6e';
  if (intensity < 0.6)   return '#4c2a9c';
  if (intensity < 0.75)  return '#6d3fbd';
  if (intensity < 0.9)   return '#8b5cf6';
  return '#a78bfa';
}

export function PeakHoursHeatmap({ data, loading }: { data: PeakHour[]; loading: boolean }) {
  const [hovered, setHovered] = useState<PeakHour | null>(null);

  // Build a 7×24 matrix
  const matrix = useMemo(() => {
    const m: Record<string, PeakHour> = {};
    data.forEach((d) => { m[`${d.day_of_week}-${d.hour}`] = d; });
    return m;
  }, [data]);

  return (
    <Card title="Peak Hours Heat Map" subtitle="Ticket volume by day × hour (darker = busier)">
      {loading ? (
        <div className="flex items-center justify-center h-48">
          <div className="w-8 h-8 rounded-full border-2 border-primary-500 border-t-transparent animate-spin" />
        </div>
      ) : (
        <div className="overflow-x-auto">
          {/* Hour labels */}
          <div className="flex mb-1 ml-9">
            {HOURS.map((h, i) => (
              <div key={i} className="flex-1 text-center text-[9px] text-neutral-600">{h}</div>
            ))}
          </div>

          {/* Rows */}
          {DAYS.map((day, dow) => (
            <div key={day} className="flex items-center gap-0.5 mb-0.5">
              <span className="w-8 text-[10px] text-neutral-600 flex-shrink-0 text-right pr-1">{day}</span>
              {HOURS.map((_, hour) => {
                const cell = matrix[`${dow}-${hour}`];
                const intensity = cell?.intensity ?? 0;
                return (
                  <div
                    key={hour}
                    className="heatmap-cell flex-1 h-5"
                    style={{ backgroundColor: intensityColor(intensity) }}
                    onMouseEnter={() => setHovered(cell ?? null)}
                    onMouseLeave={() => setHovered(null)}
                    title={cell ? `${day} ${HOURS[hour]}: ${cell.count} tickets` : ''}
                  />
                );
              })}
            </div>
          ))}

          {/* Tooltip */}
          {hovered && (
            <div className="mt-2 text-xs text-neutral-400 text-center">
              <span className="font-medium text-neutral-200">{DAYS[hovered.day_of_week]} {HOURS[hovered.hour]}</span>
              {' — '}{hovered.count} tickets ({Math.round(hovered.intensity * 100)}% of peak)
            </div>
          )}

          {/* Legend */}
          <div className="flex items-center gap-2 mt-3 justify-end">
            <span className="text-[10px] text-neutral-600">Low</span>
            {[0, 0.2, 0.4, 0.6, 0.8, 1].map((v) => (
              <div key={v} className="w-4 h-3 rounded-sm" style={{ backgroundColor: intensityColor(v) }} />
            ))}
            <span className="text-[10px] text-neutral-600">High</span>
          </div>
        </div>
      )}
    </Card>
  );
}
