import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CalendarDays,
  Clock3,
  MapPin,
  RefreshCw,
  Ticket,
  TicketX,
  Wallet,
} from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { BookingRecord, EventRecord } from '../types';
import {
  bookingReference,
  formatCurrency,
  formatDate,
  isUpcoming,
  pluralize,
} from '../lib/format';
import { eventName } from '../lib/events';
import { EventPoster } from '../components/EventPoster';
import { StatusBadge } from '../components/StatusBadge';
import { EmptyState } from '../components/EmptyState';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface BookingRow extends BookingRecord {
  eventId: string;
  eventData: EventRecord | null;
}

type Filter = 'all' | 'confirmed' | 'cancelled';

export function BookingsPage() {
  const { token } = useAuth();
  const { toast } = useToast();

  const [rows, setRows] = useState<BookingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [cancelTarget, setCancelTarget] = useState<BookingRow | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);

    try {
      const bookings = await api.myBookings(token);
      const eventIds = Array.from(
        new Set(
          bookings.map((booking) =>
            typeof booking.event === 'string' ? booking.event : booking.event._id,
          ),
        ),
      );

      const details = await Promise.allSettled(
        eventIds.map((eventId) => api.getEvent(eventId, token)),
      );
      const detailMap = new Map<string, EventRecord>();
      details.forEach((result, index) => {
        if (result.status === 'fulfilled') detailMap.set(eventIds[index], result.value);
      });

      setRows(
        bookings.map((booking) => {
          const embedded =
            booking.event && typeof booking.event === 'object' ? booking.event : null;
          const eventId =
            typeof booking.event === 'string' ? booking.event : booking.event._id;
          return {
            ...booking,
            eventId,
            eventData: embedded ?? detailMap.get(eventId) ?? null,
          };
        }),
      );
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCancel = async () => {
    if (!token || !cancelTarget) return;
    setCancelling(true);
    try {
      await api.cancelBooking(token, cancelTarget._id);
      toast.success(
        'Your seats are back in the room. The booking is now cancelled.',
        'Booking cancelled',
      );
      setCancelTarget(null);
      await load();
    } catch (caught) {
      toast.error(errorMessage(caught), 'Could not cancel');
    } finally {
      setCancelling(false);
    }
  };

  const confirmed = rows.filter((row) => row.status === 'confirmed');
  const cancelled = rows.filter((row) => row.status === 'cancelled');
  const ticketsHeld = confirmed.reduce((sum, row) => sum + row.tickets, 0);
  const totalSpend = confirmed.reduce((sum, row) => sum + row.totalAmount, 0);
  const visibleRows = rows.filter((row) => filter === 'all' || row.status === filter);

  return (
    <div>
      <section className="grain relative overflow-hidden bg-ink text-cream">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-20 -top-24 size-96 rounded-full bg-ember/20 blur-3xl"
        />
        <div className="container-page relative z-10 pb-24 pt-12 sm:pt-16">
          <p className="eyebrow text-saffron">My bookings</p>
          <div className="mt-4 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <h1 className="max-w-2xl text-balance font-display text-[clamp(3rem,7vw,5.6rem)] font-semibold leading-[0.88] tracking-[-0.055em]">
              Your nights,
              <span className="font-light italic text-cream/50"> in order.</span>
            </h1>
            <p className="max-w-sm text-sm leading-relaxed text-cream/45">
              Confirmed seats, past plans and everything in between. Cancellations stay
              open until the doors do.
            </p>
          </div>
        </div>
      </section>

      <div className="container-page relative z-20 -mt-14">
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { label: 'Confirmed bookings', value: loading ? '—' : String(confirmed.length), icon: Ticket },
            { label: 'Seats held', value: loading ? '—' : String(ticketsHeld), icon: CalendarDays },
            {
              label: 'Active spend',
              value: loading ? '—' : formatCurrency(totalSpend),
              icon: Wallet,
            },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="surface flex items-center justify-between gap-4 p-5 shadow-card"
              >
                <div>
                  <p className="font-mono text-[9px] uppercase tracking-[0.15em] text-ink/35">
                    {stat.label}
                  </p>
                  <p className="mt-1.5 font-display text-3xl font-semibold leading-none tracking-[-0.03em]">
                    {stat.value}
                  </p>
                </div>
                <span className="grid size-10 place-items-center rounded-full bg-ember/10 text-ember">
                  <Icon className="size-4" aria-hidden />
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <section className="container-page pb-20 pt-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex rounded-full border border-ink/10 bg-white/40 p-1">
            {(
              [
                { key: 'all', label: `All ${rows.length}` },
                { key: 'confirmed', label: `Confirmed ${confirmed.length}` },
                { key: 'cancelled', label: `Cancelled ${cancelled.length}` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`rounded-full px-4 py-2 text-[11px] font-bold uppercase tracking-[0.1em] transition ${
                  filter === tab.key
                    ? 'bg-ink text-cream'
                    : 'text-ink/45 hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-ink/45 transition hover:text-ember"
          >
            Find more nights
            <Ticket className="size-3.5" aria-hidden />
          </Link>
        </div>

        {error ? (
          <div className="surface mt-6 flex flex-col items-center px-6 py-14 text-center">
            <span className="grid size-14 place-items-center rounded-full bg-ember/10 text-ember">
              <AlertTriangle className="size-6" aria-hidden />
            </span>
            <h2 className="mt-5 font-display text-3xl tracking-[-0.03em]">
              We couldn’t pull up your tickets.
            </h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-ink/55">{error}</p>
            <button type="button" onClick={load} className="btn btn-primary mt-6">
              <RefreshCw className="size-4" aria-hidden />
              Try again
            </button>
          </div>
        ) : loading ? (
          <div className="mt-6 space-y-4" aria-busy="true" aria-label="Loading bookings">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="overflow-hidden rounded-[28px] border border-ink/10 bg-paper p-3"
              >
                <div className="grid gap-3 sm:grid-cols-[210px_1fr]">
                  <div className="skeleton h-[200px] rounded-[20px] sm:h-full" />
                  <div className="space-y-4 p-4">
                    <div className="skeleton h-4 w-1/4 rounded-full" />
                    <div className="skeleton h-7 w-2/3 rounded-lg" />
                    <div className="grid grid-cols-2 gap-3">
                      <div className="skeleton h-12 rounded-xl" />
                      <div className="skeleton h-12 rounded-xl" />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : visibleRows.length === 0 ? (
          <div className="mt-6">
            <EmptyState
              icon={<TicketX className="size-6" aria-hidden />}
              eyebrow={rows.length === 0 ? 'No tickets yet' : 'Nothing here'}
              title={
                rows.length === 0
                  ? 'Your ticket wallet is waiting.'
                  : filter === 'cancelled'
                    ? 'No cancellations on record.'
                    : 'No confirmed bookings right now.'
              }
              message={
                rows.length === 0
                  ? 'Book your first night and it will appear here with the event details, seat count and total.'
                  : 'Switch the filter or find another night to add to your plans.'
              }
              action={
                <Link to="/" className="btn btn-primary">
                  <Ticket className="size-4" aria-hidden />
                  Discover events
                </Link>
              }
            />
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {visibleRows.map((row, index) => {
              const event = row.eventData;
              const canCancel = row.status === 'confirmed' && Boolean(event) && isUpcoming(event!.date);
              return (
                <article
                  key={row._id}
                  className="animate-rise overflow-hidden rounded-[28px] border border-ink/10 bg-paper shadow-card"
                  style={{ animationDelay: `${Math.min(index, 5) * 55}ms` }}
                >
                  <div className="grid sm:grid-cols-[220px_1fr]">
                    <div className="p-3">
                      {event ? (
                        <EventPoster
                          event={event}
                          compact
                          className={`h-[220px] rounded-[20px] sm:h-full sm:min-h-[248px] ${
                            row.status === 'cancelled' ? 'opacity-55 grayscale' : ''
                          }`}
                        />
                      ) : (
                        <div className="grid h-[180px] place-items-center rounded-[20px] bg-ink/[0.055] sm:h-full">
                          <TicketX className="size-8 text-ink/20" aria-hidden />
                        </div>
                      )}
                    </div>

                    <div className="border-t border-dashed border-ink/15 p-5 sm:border-l sm:border-t-0 sm:p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <StatusBadge status={row.status} />
                          <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink/30">
                            {bookingReference(row._id)}
                          </span>
                        </div>
                        <span className="inline-flex items-center gap-1.5 text-[10px] text-ink/35">
                          <Clock3 className="size-3" aria-hidden />
                          Booked {formatDate(row.bookedAt ?? row.createdAt)}
                        </span>
                      </div>

                      <h2 className="mt-3 font-display text-[2rem] font-semibold leading-[0.95] tracking-[-0.04em] sm:text-4xl">
                        {event ? eventName(event) : 'Event no longer listed'}
                      </h2>

                      {event?.description?.trim() ? (
                        <p className="mt-2 line-clamp-2 text-[11.5px] leading-relaxed text-ink/45">
                          {event.description}
                        </p>
                      ) : null}

                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        <div className="flex items-start gap-2.5">
                          <CalendarDays className="mt-0.5 size-4 shrink-0 text-ember" aria-hidden />
                          <div>
                            <p className="font-mono text-[8px] uppercase tracking-[0.14em] text-ink/30">
                              When
                            </p>
                            <p className="mt-0.5 text-xs font-semibold text-ink/70">
                              {event ? formatDate(event.date) : 'Details unavailable'}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-start gap-2.5">
                          <MapPin className="mt-0.5 size-4 shrink-0 text-ember" aria-hidden />
                          <div>
                            <p className="font-mono text-[8px] uppercase tracking-[0.14em] text-ink/30">
                              Where
                            </p>
                            <p className="mt-0.5 text-xs font-semibold text-ink/70">
                              {event?.venue ?? 'Venue unavailable'}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="mt-5 flex flex-wrap items-end justify-between gap-4 border-t border-ink/10 pt-4">
                        <div className="flex gap-8">
                          <div>
                            <p className="font-mono text-[8px] uppercase tracking-[0.14em] text-ink/30">
                              Seats
                            </p>
                            <p className="mt-0.5 text-sm font-bold">
                              {row.tickets} {pluralize(row.tickets, 'ticket')}
                            </p>
                          </div>
                          <div>
                            <p className="font-mono text-[8px] uppercase tracking-[0.14em] text-ink/30">
                              Total
                            </p>
                            <p className="mt-0.5 font-display text-xl font-semibold leading-none tracking-[-0.03em]">
                              {formatCurrency(row.totalAmount)}
                            </p>
                          </div>
                        </div>

                        {canCancel ? (
                          <button
                            type="button"
                            onClick={() => setCancelTarget(row)}
                            className="btn btn-ghost px-4 py-2.5 text-xs"
                          >
                            Cancel booking
                          </button>
                        ) : row.status === 'confirmed' && event ? (
                          <span className="rounded-full bg-ink/[0.045] px-3 py-1.5 text-[10px] font-semibold text-ink/35">
                            Cancellation closed
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Release these seats?"
        message={
          cancelTarget
            ? `${cancelTarget.tickets} ${pluralize(
                cancelTarget.tickets,
                'ticket',
              )} for ${
                cancelTarget.eventData ? eventName(cancelTarget.eventData) : 'this event'
              } will be cancelled. The seats return to the room immediately and the ${formatCurrency(
                cancelTarget.totalAmount,
              )} total is released. This cannot be undone.`
            : ''
        }
        confirmLabel="Cancel booking"
        cancelLabel="Keep my seats"
        destructive
        busy={cancelling}
        onConfirm={handleCancel}
        onClose={() => {
          if (!cancelling) setCancelTarget(null);
        }}
      />
    </div>
  );
}
