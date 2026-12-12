import { Music2, Sparkles, Trophy, Users, type LucideIcon } from 'lucide-react';
import type { EventCategory, EventRecord } from '../types';
import {
  categoryLabel,
  categoryTheme,
  eventCode,
  eventName,
  firstLetter,
} from '../lib/events';
import { formatDate, formatTime } from '../lib/format';

const categoryIcons: Record<EventCategory, LucideIcon> = {
  concert: Music2,
  conference: Users,
  sports: Trophy,
  theatre: Sparkles,
  other: Sparkles,
};

interface EventPosterProps {
  event: EventRecord;
  compact?: boolean;
  className?: string;
}

export function EventPoster({ event, compact = false, className = '' }: EventPosterProps) {
  const Icon = categoryIcons[event.category] ?? Sparkles;

  return (
    <div
      className={`relative isolate overflow-hidden text-cream ${categoryTheme(event.category)} ${className}`}
    >
      <div className="poster-lines pointer-events-none absolute inset-0 opacity-55" aria-hidden />
      <div className="poster-rings pointer-events-none absolute inset-0 opacity-45" aria-hidden />
      <div
        className={`pointer-events-none absolute -bottom-8 right-0 select-none font-display font-semibold italic leading-none text-white/10 ${
          compact ? 'text-[9rem]' : 'text-[12rem]'
        }`}
        aria-hidden
      >
        {firstLetter(event)}
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/10" aria-hidden />

      <div
        className={`relative z-10 flex h-full flex-col justify-between ${
          compact ? 'p-4' : 'p-5 sm:p-6'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-cream/25 bg-black/15 px-2.5 py-1 font-mono text-[9px] font-medium uppercase tracking-[0.18em] text-cream/90 backdrop-blur-sm">
            <Icon className="size-3" aria-hidden />
            {categoryLabel(event.category)}
          </span>
          <span className="shrink-0 whitespace-nowrap rounded-full border border-cream/20 bg-black/15 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.16em] text-cream/70 backdrop-blur-sm">
            {eventCode(event)}
          </span>
        </div>

        <div className={compact ? 'mt-6' : 'mt-10'}>
          <h3
            className={`text-balance font-display font-semibold leading-[0.92] tracking-[-0.04em] text-cream ${
              compact ? 'text-2xl' : 'text-[2.15rem] sm:text-[2.5rem]'
            }`}
          >
            {eventName(event)}
          </h3>
          <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[9px] uppercase tracking-[0.13em] text-cream/65">
            <span>{formatDate(event.date)}</span>
            {!compact ? (
              <>
                <span className="size-0.5 rounded-full bg-cream/40" aria-hidden />
                <span>{formatTime(event.date)}</span>
                <span className="size-0.5 rounded-full bg-cream/40" aria-hidden />
                <span className="max-w-[150px] truncate">{event.venue}</span>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
