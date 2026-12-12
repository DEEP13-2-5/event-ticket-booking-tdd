import { useEffect, useState } from 'react';
import { AlertCircle, ArrowUpRight, CalendarDays, CheckCircle2, MapPin } from 'lucide-react';
import type { EventRecord, Feedback } from '../types';
import { eventName, eventPrice, seatPercentage } from '../lib/events';
import { daysUntil, formatCurrency, formatDate, isUpcoming } from '../lib/format';
import { EventPoster } from './EventPoster';
import { QuantityStepper } from './QuantityStepper';
import { Spinner } from './Spinner';

interface EventCardProps {
  event: EventRecord;
  index?: number;
  isBooking?: boolean;
  feedback?: Feedback;
  onBook: (tickets: number) => void;
}

export function EventCard({
  event,
  index = 0,
  isBooking = false,
  feedback,
  onBook,
}: EventCardProps) {
  const [tickets, setTickets] = useState(1);
  const soldOut = event.availableSeats <= 0;
  const eventStarted = !isUpcoming(event.date);
  const availablePercentage = seatPercentage(event);
  const tight = availablePercentage <= 25 && !soldOut;

  useEffect(() => {
    setTickets((current) =>
      Math.max(1, Math.min(current, Math.max(1, event.availableSeats))),
    );
  }, [event.availableSeats]);

  return (
    <article
      className="animate-rise group flex flex-col overflow-hidden rounded-[30px] border border-ink/10 bg-paper shadow-card transition duration-300 hover:-translate-y-1 hover:border-ink/20 hover:shadow-lift"
      style={{ animationDelay: `${Math.min(index, 6) * 65}ms` }}
    >
      <EventPoster event={event} className="h-[252px] shrink-0 sm:h-[268px]" />

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink/55">
            <CalendarDays className="size-3.5 text-ember" aria-hidden />
            {formatDate(event.date)}
          </span>
          <span className="font-mono text-[9px] uppercase tracking-[0.15em] text-ink/35">
            {daysUntil(event.date)}
          </span>
        </div>

        <p className="mt-2 flex items-center gap-1.5 text-xs text-ink/50">
          <MapPin className="size-3.5 shrink-0 text-ink/35" aria-hidden />
          <span className="truncate">{event.venue}</span>
        </p>

        {event.description?.trim() ? (
          <p className="mt-2.5 line-clamp-2 text-[11.5px] leading-relaxed text-ink/45">
            {event.description}
          </p>
        ) : null}

        <div className="mt-5 flex items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[9px] uppercase tracking-[0.15em] text-ink/35">
              From
            </p>
            <p className="mt-0.5 font-display text-[1.65rem] font-semibold leading-none tracking-[-0.03em]">
              {formatCurrency(eventPrice(event))}
              <span className="ml-1 font-sans text-[10px] font-medium tracking-normal text-ink/35">
                / ticket
              </span>
            </p>
            {tickets > 1 ? (
              <p className="mt-1.5 font-mono text-[9px] uppercase tracking-[0.1em] text-ember/80">
                {tickets} tickets · {formatCurrency(eventPrice(event) * tickets)} total
              </p>
            ) : null}
          </div>
          <div className="text-right">
            <p className={`text-sm font-bold ${soldOut ? 'text-ink/35' : tight ? 'text-ember' : 'text-ink'}`}>
              {soldOut ? 'Sold out' : `${event.availableSeats} left`}
            </p>
            <p className="text-[10px] text-ink/35">of {event.totalSeats} seats</p>
          </div>
        </div>

        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink/10" aria-hidden>
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              soldOut ? 'bg-ink/20' : tight ? 'bg-ember' : 'bg-[#758f56]'
            }`}
            style={{ width: `${soldOut ? 0 : Math.max(4, availablePercentage)}%` }}
          />
        </div>

        <div className="mt-5 grid grid-cols-[auto_1fr] items-center gap-2.5 border-t border-ink/10 pt-5">
          <QuantityStepper
            value={tickets}
            onChange={setTickets}
            max={Math.max(1, event.availableSeats)}
            disabled={soldOut || isBooking}
            label={`Tickets for ${eventName(event)}`}
          />
          <button
            type="button"
            className="btn btn-primary h-[46px] w-full px-3 text-[13px]"
            onClick={() => onBook(tickets)}
            disabled={soldOut || eventStarted || isBooking}
          >
            {isBooking ? <Spinner /> : null}
            {isBooking
              ? 'Reserving…'
              : eventStarted
                ? 'Booking closed'
                : soldOut
                  ? 'Sold out'
                  : 'Book now'}
            {!isBooking && !soldOut && !eventStarted ? (
              <ArrowUpRight className="size-4" aria-hidden />
            ) : null}
          </button>
        </div>

        {feedback ? (
          <div
            className={`mt-3 flex items-start gap-2 rounded-xl px-3 py-2 text-[11px] leading-snug ${
              feedback.kind === 'success'
                ? 'bg-[#eef3e3] text-[#4c6539]'
                : 'bg-[#fff1eb] text-[#a5381d]'
            }`}
            role="status"
          >
            {feedback.kind === 'success' ? (
              <CheckCircle2 className="mt-px size-3.5 shrink-0" aria-hidden />
            ) : (
              <AlertCircle className="mt-px size-3.5 shrink-0" aria-hidden />
            )}
            {feedback.message}
          </div>
        ) : null}
      </div>
    </article>
  );
}
