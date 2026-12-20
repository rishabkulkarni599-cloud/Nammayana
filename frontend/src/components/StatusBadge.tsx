import React from 'react';
import type { DataStatusBadge } from '../types/transit';

const BADGE_STYLES: Record<DataStatusBadge, { label: string; className: string; dot: string }> = {
  LIVE_GPS: {
    label: 'Live GPS',
    className: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    dot: 'bg-emerald-500 animate-pulse',
  },
  RECENTLY_UPDATED: {
    label: 'Recently Updated',
    className: 'bg-teal-100 text-teal-800 border-teal-200',
    dot: 'bg-teal-500',
  },
  SCHEDULED: {
    label: 'Scheduled',
    className: 'bg-sky-100 text-sky-800 border-sky-200',
    dot: 'bg-sky-500',
  },
  ESTIMATED_FARE: {
    label: 'Estimated Fare',
    className: 'bg-amber-100 text-amber-800 border-amber-200',
    dot: 'bg-amber-500',
  },
  LIVE_TRACKING_UNAVAILABLE: {
    label: 'Tracking Unavailable',
    className: 'bg-slate-100 text-slate-700 border-slate-200',
    dot: 'bg-slate-400',
  },
};

export const StatusBadge: React.FC<{ badge: DataStatusBadge }> = ({ badge }) => {
  const cfg = BADGE_STYLES[badge] || BADGE_STYLES.ESTIMATED_FARE;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${cfg.className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
};
