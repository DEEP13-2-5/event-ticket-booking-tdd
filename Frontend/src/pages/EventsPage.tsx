import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  MapPin,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Ticket,
  X,
} from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { EVENT_CATEGORIES, type EventRecord, type EventSearchFilters, type Feedback } from '../types';
import { categoryLabel } from '../lib/events';
import { formatCurrency, pluralize } from '../lib/format';
import { EventCard } from '../components/EventCard';
import { EmptyState } from '../components/EmptyState';

const emptyFilters: EventSearchFilters = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

type Mode = 'upcoming' | 'search';

function EventCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-[30px] border border-ink/10 bg-paper">
      <div className="skeleton h-[260px]" />
      <div className="space-y-4 p-6">
        <div className="skeleton h-3 w-2/3 rounded-full" />
        <div className="skeleton h-3 w-1/2 rounded-full" />
        <div className="skeleton h-10 w-1/3 rounded-xl" />
        <div className="skeleton h-1.5 w-full rounded-full" />
        <div className="flex gap-2">
          <div className="skeleton h-11 w-28 rounded-full" />
          <div className="skeleton h-11 flex-1 rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function EventsPage() {
  const { token } = useAuth();
  const { toast } = useToast();
  const requestRef = useRef<AbortController | null>(null);

  const [events, setEvents] = useState<EventRecord[]>([]);
  const [filters, setFilters] = useState<EventSearchFilters>(emptyFilters);
  const [mode, setMode] = useState<Mode>('upcoming');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bookingId, setBookingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Record<string, Feedback>>({});

  const load = useCallback(
    async (options: { mode: Mode; filters?: EventSearchFilters }) => {
      if (!token) return;
      requestRef.current?.abort();
      const controller = new AbortController();
      requestRef.current = controller;
      setLoading(true);
      setError(null);

      try {
        const data =
          options.mode === 'search'
            ? await api.searchEvents(token, options.filters ?? {}, controller.signal)
            : await api.listEvents(token, controller.signal);
        setEvents(data);
        setMode(options.mode);
      } catch (caught) {
        if (caught instanceof DOMException && caught.name === 'AbortError') return;
        setError(errorMessage(caught));
      } finally {
        if (requestRef.current === controller) setLoading(false);
      }
    },
    [token],
  );

  useEffect(() => {
    load({ mode: 'upcoming' });
    return () => requestRef.current?.abort();
  }, [load]);

  const setFilter = (key: keyof EventSearchFilters, value: string) => {
    setFilters((current) => ({ ...current, [key]: value }));
  };

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    load({ mode: 'search', filters });
  };

  const reset = () => {
    setFilters(emptyFilters);
    load({ mode: 'upcoming' });
  };

  const chooseCategory = (category: string) => {
    const next = { ...filters, category };
    setFilters(next);
    load({ mode: 'search', filters: next });
  };

  const handleBook = async (event: EventRecord, tickets: number) => {
    if (!token) return;
    setBookingId(event._id);
    setFeedback((current) => {
      const next = { ...current };
      delete next[event._id];
      return next;
    });

    try {
      const booking = await api.bookEvent(token, event._id, tickets);
      setEvents((current) =>
        current.map((item) =>
          item._id === event._id
            ? { ...item, availableSeats: Math.max(0, item.availableSeats - tickets) }
            : item,
        ),
      );
      toast.success(
        `${tickets} ${pluralize(tickets, 'ticket')} secured · ${formatCurrency(
            booking.totalAmount,
        )}`,
        'You’re on the list',
      );
      try {
        const updatedEvent = await api.getEvent(event._id, token);
        setEvents((current) =>
            current.map((item) => (item._id === event._id ? updatedEvent : item)),
        );
      } catch (refreshError) {
        toast.error(
            `Booking succeeded, but availability could not be refreshed: ${errorMessage(refreshError)}`,
            'Booking confirmed',
        );
      }
      const message = `${tickets} ${pluralize(tickets, 'ticket')} secured · ${formatCurrency(
        booking.totalAmount,
      )}`;
      setFeedback((current) => ({
        ...current,
        [event._id]: { kind: 'success', message },
      }));
    } catch (caught) {
      const message = errorMessage(caught);
      setFeedback((current) => ({
        ...current,
        [event._id]: { kind: 'error', message },
      }));
      toast.error(message, 'Could not book');
    } finally {
      setBookingId(null);
    }
  };

  const availableSeats = events.reduce((sum, event) => sum + event.availableSeats, 0);
  const soldOut = events.filter((event) => event.availableSeats <= 0).length;
  const activeFilterCount = Object.values(filters).filter((value) => value.trim()).length;

  return (
    <div>
      <section className="grain relative overflow-hidden border-b border-ink/10">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-saffron/20 blur-3xl"
        />
        <div className="container-page relative z-10 pb-28 pt-12 sm:pt-16">
          <div className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
            <div className="animate-rise">
              <p className="eyebrow inline-flex items-center gap-2 text-ink/45">
                <span className="size-1.5 rounded-full bg-ember" />
                Now showing · Live availability
              </p>
              <h1 className="mt-5 text-balance font-display text-[clamp(3rem,7vw,6rem)] font-semibold leading-[0.88] tracking-[-0.055em]">
                Your next
                <span className="block font-light italic text-ember">great night.</span>
              </h1>
              <p className="mt-6 max-w-lg text-sm leading-relaxed text-ink/55 sm:text-[15px]">
                Every listing below is actually on sale. Filter the city down to the one
                night that feels like yours — then take the seats before someone else does.
              </p>
            </div>

            <div className="animate-rise rounded-[28px] border border-ink/10 bg-ink p-6 text-cream shadow-lift [animation-delay:100ms]">
              <div className="flex items-center justify-between">
                <p className="eyebrow text-cream/40">The pulse</p>
                <Sparkles className="size-4 text-saffron" aria-hidden />
              </div>
              <div className="mt-6 grid grid-cols-3 divide-x divide-cream/10">
                <div className="pr-3">
                  <p className="font-display text-3xl font-semibold leading-none">
                    {loading ? '—' : events.length}
                  </p>
                  <p className="mt-1.5 font-mono text-[8px] uppercase tracking-[0.14em] text-cream/40">
                    On show
                  </p>
                </div>
                <div className="px-3">
                  <p className="font-display text-3xl font-semibold leading-none">
                    {loading ? '—' : availableSeats}
                  </p>
                  <p className="mt-1.5 font-mono text-[8px] uppercase tracking-[0.14em] text-cream/40">
                    Seats open
                  </p>
                </div>
                <div className="pl-3">
                  <p className="font-display text-3xl font-semibold leading-none">
                    {loading ? '—' : soldOut}
                  </p>
                  <p className="mt-1.5 font-mono text-[8px] uppercase tracking-[0.14em] text-cream/40">
                    Sold out
                  </p>
                </div>
              </div>
              <div className="mt-5 flex items-center gap-2 border-t border-cream/10 pt-4 text-[11px] text-cream/45">
                <Ticket className="size-3.5 text-saffron" aria-hidden />
                Seats update the moment a booking is made.
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="container-page relative z-20 -mt-20">
        <form
          onSubmit={handleSearch}
          className="surface animate-rise p-5 shadow-lift sm:p-6"
          aria-label="Search events"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="grid size-9 place-items-center rounded-full bg-ember/10 text-ember">
                <SlidersHorizontal className="size-4" aria-hidden />
              </span>
              <div>
                <p className="font-display text-xl font-semibold leading-none tracking-[-0.03em]">
                  Find your frequency
                </p>
                <p className="mt-1 text-[11px] text-ink/40">
                  Narrow by name, venue, category, date or price.
                </p>
              </div>
            </div>
            <span className="chip">
              {activeFilterCount > 0 ? `${activeFilterCount} filters` : 'Upcoming only'}
            </span>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-[1.3fr_1.2fr_1fr_1fr_1fr_0.8fr_0.8fr]">
            <div>
              <label htmlFor="search-name" className="field-label">
                Event name
              </label>
              <input
                id="search-name"
                type="text"
                value={filters.name}
                onChange={(event) => setFilter('name', event.target.value)}
                placeholder="Jazz, summit, derby…"
                className="field"
              />
            </div>
            <div>
              <label htmlFor="search-venue" className="field-label">
                Venue
              </label>
              <input
                id="search-venue"
                type="text"
                value={filters.venue}
                onChange={(event) => setFilter('venue', event.target.value)}
                placeholder="Mumbai, Prithvi…"
                className="field"
              />
            </div>
            <div>
              <label htmlFor="search-category" className="field-label">
                Category
              </label>
              <select
                id="search-category"
                value={filters.category}
                onChange={(event) => setFilter('category', event.target.value)}
                className="field appearance-none"
              >
                <option value="">All categories</option>
                {EVENT_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {categoryLabel(category)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="search-start" className="field-label">
                From date
              </label>
              <input
                id="search-start"
                type="date"
                value={filters.startDate}
                onChange={(event) => setFilter('startDate', event.target.value)}
                className="field"
              />
            </div>
            <div>
              <label htmlFor="search-end" className="field-label">
                To date
              </label>
              <input
                id="search-end"
                type="date"
                value={filters.endDate}
                onChange={(event) => setFilter('endDate', event.target.value)}
                className="field"
              />
            </div>
            <div>
              <label htmlFor="search-min" className="field-label">
                Min ₹
              </label>
              <input
                id="search-min"
                type="number"
                min={0}
                inputMode="numeric"
                value={filters.minPrice}
                onChange={(event) => setFilter('minPrice', event.target.value)}
                placeholder="0"
                className="field"
              />
            </div>
            <div>
              <label htmlFor="search-max" className="field-label">
                Max ₹
              </label>
              <input
                id="search-max"
                type="number"
                min={0}
                inputMode="numeric"
                value={filters.maxPrice}
                onChange={(event) => setFilter('maxPrice', event.target.value)}
                placeholder="5000"
                className="field"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5">
            <button type="button" onClick={reset} className="btn btn-ghost py-2.5 text-[13px]">
              <X className="size-3.5" aria-hidden />
              Reset
            </button>
            <button type="submit" className="btn btn-primary py-2.5 text-[13px]">
              <Search className="size-3.5" aria-hidden />
              Search events
            </button>
          </div>
        </form>
      </div>

      <section className="container-page pb-20 pt-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
            <button
              type="button"
              onClick={() => chooseCategory('')}
              aria-pressed={filters.category === ''}
              className={`shrink-0 rounded-full px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.1em] transition ${
                filters.category === ''
                  ? 'bg-ink text-cream'
                  : 'border border-ink/10 bg-white/40 text-ink/50 hover:border-ink/25 hover:text-ink'
              }`}
            >
              All events
            </button>
            {EVENT_CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => chooseCategory(category)}
                aria-pressed={filters.category === category}
                className={`shrink-0 rounded-full px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.1em] transition ${
                  filters.category === category
                    ? 'bg-ink text-cream'
                    : 'border border-ink/10 bg-white/40 text-ink/50 hover:border-ink/25 hover:text-ink'
                }`}
              >
                {categoryLabel(category)}
              </button>
            ))}
          </div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink/35">
            {loading ? 'Reading the room…' : `${events.length} ${pluralize(events.length, 'event')} ${mode === 'search' ? 'found' : 'upcoming'}`}
          </p>
        </div>

        {error ? (
          <div className="surface mt-6 flex flex-col items-center px-6 py-14 text-center">
            <span className="grid size-14 place-items-center rounded-full bg-ember/10 text-ember">
              <AlertTriangle className="size-6" aria-hidden />
            </span>
            <h2 className="mt-5 font-display text-3xl tracking-[-0.03em]">Couldn’t load the listings.</h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-ink/55">{error}</p>
            <button
              type="button"
              onClick={() => load({ mode: 'upcoming' })}
              className="btn btn-primary mt-6"
            >
              <RefreshCw className="size-4" aria-hidden />
              Try again
            </button>
          </div>
        ) : loading ? (
          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label="Loading events">
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <EventCardSkeleton key={item} />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="mt-6">
            <EmptyState
              icon={<CalendarDays className="size-6" aria-hidden />}
              eyebrow={mode === 'search' ? 'No matches' : 'Between shows'}
              title={
                mode === 'search'
                  ? 'Nothing on that frequency.'
                  : 'The stage is being set.'
              }
              message={
                mode === 'search'
                  ? 'Try a wider date range, a different category, or clear the filters to see everything that’s coming up.'
                  : 'No upcoming events are published yet. Check back soon — the next announcement is usually worth the wait.'
              }
              action={
                <button type="button" onClick={reset} className="btn btn-primary">
                  <RefreshCw className="size-4" aria-hidden />
                  Show all upcoming events
                </button>
              }
            />
          </div>
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {events.map((event, index) => (
              <EventCard
                key={event._id}
                event={event}
                index={index}
                isBooking={bookingId === event._id}
                feedback={feedback[event._id]}
                onBook={(tickets) => handleBook(event, tickets)}
              />
            ))}
          </div>
        )}

        <div className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-ink/10 pt-5 font-mono text-[9px] uppercase tracking-[0.16em] text-ink/30">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="size-3" aria-hidden />
            Venues across India
          </span>
          <span>All prices include the seat, not the memories</span>
        </div>
      </section>
    </div>
  );
}
