import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarDays,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  EVENT_CATEGORIES,
  type EventCategory,
  type EventPayload,
  type EventRecord,
} from '../types';
import {
  categoryLabel,
  categoryTheme,
  eventName,
  eventPrice,
  firstLetter,
} from '../lib/events';
import { formatCurrency, formatDate, toDateTimeLocal } from '../lib/format';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Spinner } from '../components/Spinner';

interface FormState {
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: EventCategory;
  date: string;
  price: string;
  totalSeats: string;
}

function blankForm(): FormState {
  const date = new Date();
  date.setDate(date.getDate() + 14);
  date.setHours(19, 0, 0, 0);
  return {
    eventCode: '',
    name: '',
    description: '',
    venue: '',
    category: 'concert',
    date: toDateTimeLocal(date.toISOString()),
    price: '',
    totalSeats: '',
  };
}

function AdminThumb({ event }: { event: EventRecord }) {
  return (
    <div
      className={`relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-2xl text-cream ${categoryTheme(
        event.category,
      )}`}
      aria-hidden
    >
      <div className="poster-rings absolute inset-0 opacity-50" />
      <span className="relative font-display text-2xl font-semibold italic">
        {firstLetter(event)}
      </span>
    </div>
  );
}

export function AdminPage() {
  const { token } = useAuth();
  const { toast } = useToast();
  const formPanelRef = useRef<HTMLDivElement>(null);

  const [events, setEvents] = useState<EventRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [mode, setMode] = useState<'create' | 'edit'>('create');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(blankForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [seatsTarget, setSeatsTarget] = useState<EventRecord | null>(null);
  const [seatsValue, setSeatsValue] = useState('10');
  const [addingSeats, setAddingSeats] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<EventRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadEvents = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      setEvents(await api.listEvents(token));
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const scrollToForm = () => {
    window.setTimeout(() => {
      formPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  };

  const startCreate = () => {
    setMode('create');
    setEditingId(null);
    setForm(blankForm());
    setFormError(null);
    scrollToForm();
  };

  const startEdit = (event: EventRecord) => {
    setMode('edit');
    setEditingId(event._id);
    setForm({
      eventCode: event.eventCode,
      name: eventName(event),
      description: event.description ?? '',
      venue: event.venue,
      category: event.category,
      date: toDateTimeLocal(event.date),
      price: String(eventPrice(event)),
      totalSeats: String(event.totalSeats),
    });
    setFormError(null);
    scrollToForm();
  };

  const handleSubmit = async (submitEvent: FormEvent<HTMLFormElement>) => {
    submitEvent.preventDefault();
    if (!token) return;
    setFormError(null);

    const price = Number(form.price);
    const totalSeats = Number(form.totalSeats);

    if (!form.eventCode.trim() || !form.name.trim() || !form.venue.trim() || !form.date) {
      setFormError('Event code, name, venue and date are required.');
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      setFormError('Ticket price must be zero or a positive number.');
      return;
    }
    if (!Number.isInteger(totalSeats) || totalSeats < 1) {
      setFormError('Total seats must be a positive whole number.');
      return;
    }

    const parsedDate = new Date(form.date);
    if (Number.isNaN(parsedDate.getTime())) {
      setFormError('Choose a valid event date and time.');
      return;
    }

    const payload: EventPayload = {
      eventCode: form.eventCode.trim(),
      name: form.name.trim(),
      description: form.description.trim(),
      venue: form.venue.trim(),
      category: form.category,
      date: parsedDate.toISOString(),
      price,
      totalSeats,
    };

    setSaving(true);
    try {
      if (mode === 'edit' && editingId) {
        await api.updateEvent(token, editingId, payload);
        toast.success('The listing has been updated for everyone.', 'Event updated');
      } else {
        await api.createEvent(token, payload);
        toast.success('The new event is now live on Discover.', 'Event created');
      }
      setMode('create');
      setEditingId(null);
      setForm(blankForm());
      await loadEvents();
    } catch (caught) {
      const message = errorMessage(caught);
      setFormError(message);
      toast.error(message, mode === 'edit' ? 'Could not update' : 'Could not create');
    } finally {
      setSaving(false);
    }
  };

  const handleAddSeats = async () => {
    if (!token || !seatsTarget) return;
    const seats = Number(seatsValue);
    if (!Number.isInteger(seats) || seats < 1) {
      toast.error('Enter a positive whole number of seats.', 'Invalid seat count');
      return;
    }

    setAddingSeats(true);
    try {
      await api.addSeats(token, seatsTarget._id, seats);
      toast.success(
        `${seats} seats added to ${eventName(seatsTarget)}.`,
        'Capacity updated',
      );
      setSeatsTarget(null);
      await loadEvents();
    } catch (caught) {
      toast.error(errorMessage(caught), 'Could not add seats');
    } finally {
      setAddingSeats(false);
    }
  };

  const handleDelete = async () => {
    if (!token || !deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteEvent(token, deleteTarget._id);
      toast.success(`${eventName(deleteTarget)} has been removed.`, 'Event deleted');
      if (editingId === deleteTarget._id) {
        setMode('create');
        setEditingId(null);
        setForm(blankForm());
      }
      setDeleteTarget(null);
      await loadEvents();
    } catch (caught) {
      toast.error(errorMessage(caught), 'Could not delete');
    } finally {
      setDeleting(false);
    }
  };

  const totalSeats = events.reduce((sum, event) => sum + event.totalSeats, 0);
  const availableSeats = events.reduce((sum, event) => sum + event.availableSeats, 0);
  const soldOut = events.filter((event) => event.availableSeats <= 0).length;

  return (
    <div className="bg-[#0f0e0c] text-cream">
      <section className="grain relative overflow-hidden border-b border-cream/10">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-32 size-[28rem] rounded-full bg-ember/20 blur-3xl"
        />
        <div className="container-page relative z-10 pb-14 pt-12 sm:pt-16">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="eyebrow inline-flex items-center gap-2 text-saffron">
                <span className="size-1.5 rounded-full bg-ember" />
                Admin · Control room
              </p>
              <h1 className="mt-4 text-balance font-display text-[clamp(3rem,7vw,5.8rem)] font-semibold leading-[0.88] tracking-[-0.055em]">
                Run the room.
              </h1>
              <p className="mt-5 max-w-lg text-sm leading-relaxed text-cream/45">
                Publish events, adjust capacity and keep the programme clean. Every change
                is reflected on the public listings immediately.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button type="button" onClick={startCreate} className="btn btn-light">
                <Plus className="size-4" aria-hidden />
                New event
              </button>
              <Link to="/" className="btn btn-dark-ghost">
                <ArrowLeft className="size-4" aria-hidden />
                Live listings
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="container-page py-10">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: 'Published events', value: loading ? '—' : String(events.length), icon: CalendarDays },
            { label: 'Total capacity', value: loading ? '—' : String(totalSeats), icon: Users },
            { label: 'Seats available', value: loading ? '—' : String(availableSeats), icon: Wallet },
            { label: 'Sold out', value: loading ? '—' : String(soldOut), icon: AlertTriangle },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="flex items-center justify-between gap-4 rounded-2xl border border-cream/10 bg-cream/[0.035] p-5"
              >
                <div>
                  <p className="font-mono text-[9px] uppercase tracking-[0.15em] text-cream/35">
                    {stat.label}
                  </p>
                  <p className="mt-1.5 font-display text-3xl font-semibold leading-none tracking-[-0.03em]">
                    {stat.value}
                  </p>
                </div>
                <Icon className="size-4 text-saffron/70" aria-hidden />
              </div>
            );
          })}
        </div>

        <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
          <div className="min-w-0">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="eyebrow text-cream/35">The programme</p>
                <h2 className="mt-2 font-display text-3xl font-semibold tracking-[-0.035em]">
                  Upcoming events
                </h2>
              </div>
              <button
                type="button"
                onClick={loadEvents}
                disabled={loading}
                className="grid size-10 place-items-center rounded-full border border-cream/15 text-cream/55 transition hover:border-cream/35 hover:text-cream disabled:opacity-40"
                aria-label="Refresh events"
                title="Refresh events"
              >
                <RefreshCw className={`size-4 ${loading ? 'spin' : ''}`} aria-hidden />
              </button>
            </div>

            {error ? (
              <div className="mt-5 rounded-[28px] border border-ember/25 bg-ember/[0.06] p-8 text-center">
                <AlertTriangle className="mx-auto size-7 text-ember" aria-hidden />
                <h3 className="mt-4 font-display text-2xl">Couldn’t load the programme.</h3>
                <p className="mt-2 text-sm text-cream/45">{error}</p>
                <button type="button" onClick={loadEvents} className="btn btn-light mt-5">
                  <RefreshCw className="size-4" aria-hidden />
                  Try again
                </button>
              </div>
            ) : loading ? (
              <div className="mt-5 space-y-3" aria-busy="true" aria-label="Loading events">
                {[0, 1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="flex items-center gap-4 rounded-2xl border border-cream/10 bg-cream/[0.025] p-4"
                  >
                    <div className="skeleton size-16 rounded-2xl opacity-20" />
                    <div className="flex-1 space-y-3">
                      <div className="skeleton h-3 w-1/3 rounded-full opacity-20" />
                      <div className="skeleton h-3 w-1/2 rounded-full opacity-20" />
                    </div>
                  </div>
                ))}
              </div>
            ) : events.length === 0 ? (
              <div className="mt-5 rounded-[28px] border border-dashed border-cream/15 px-6 py-14 text-center">
                <span className="mx-auto grid size-12 place-items-center rounded-full bg-cream/[0.06] text-cream/40">
                  <CalendarDays className="size-5" aria-hidden />
                </span>
                <h3 className="mt-4 font-display text-2xl">The programme is empty.</h3>
                <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-cream/40">
                  Create the first event using the form. It will appear here and on the
                  public Discover page.
                </p>
                <button type="button" onClick={startCreate} className="btn btn-light mt-5">
                  <Plus className="size-4" aria-hidden />
                  Create an event
                </button>
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                {events.map((event) => (
                  <article
                    key={event._id}
                    className="group rounded-2xl border border-cream/10 bg-cream/[0.025] p-4 transition hover:border-cream/20 hover:bg-cream/[0.04]"
                  >
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                      <div className="flex min-w-0 flex-1 items-center gap-4">
                        <AdminThumb event={event} />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[9px] uppercase tracking-[0.15em] text-saffron/80">
                              {event.eventCode}
                            </span>
                            <span className="size-0.5 rounded-full bg-cream/25" aria-hidden />
                            <span className="font-mono text-[9px] uppercase tracking-[0.15em] text-cream/35">
                              {categoryLabel(event.category)}
                            </span>
                          </div>
                          <h3 className="mt-1 truncate font-display text-xl font-semibold tracking-[-0.03em]">
                            {eventName(event)}
                          </h3>
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-cream/35">
                            <span className="inline-flex items-center gap-1">
                              <CalendarDays className="size-3" aria-hidden />
                              {formatDate(event.date)}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="size-3" aria-hidden />
                              <span className="max-w-[180px] truncate">{event.venue}</span>
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-4 border-t border-cream/10 pt-3 lg:w-[260px] lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
                        <div>
                          <p className="font-mono text-[8px] uppercase tracking-[0.14em] text-cream/30">
                            Seats
                          </p>
                          <p className="mt-0.5 text-xs font-bold">
                            {event.availableSeats}
                            <span className="font-normal text-cream/30"> / {event.totalSeats}</span>
                          </p>
                        </div>
                        <div>
                          <p className="font-mono text-[8px] uppercase tracking-[0.14em] text-cream/30">
                            Price
                          </p>
                          <p className="mt-0.5 text-xs font-bold">{formatCurrency(eventPrice(event))}</p>
                        </div>
                        <div>
                          <p className="font-mono text-[8px] uppercase tracking-[0.14em] text-cream/30">
                            Status
                          </p>
                          <p
                            className={`mt-0.5 text-[10px] font-bold uppercase tracking-[0.1em] ${
                              event.availableSeats <= 0 ? 'text-ember' : 'text-sage'
                            }`}
                          >
                            {event.availableSeats <= 0 ? 'Sold out' : 'On sale'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 border-t border-cream/10 pt-3 lg:border-t-0 lg:pt-0">
                        <button
                          type="button"
                          onClick={() => startEdit(event)}
                          className="grid size-9 place-items-center rounded-full border border-cream/10 text-cream/50 transition hover:border-cream/30 hover:bg-cream/10 hover:text-cream"
                          aria-label={`Edit ${eventName(event)}`}
                          title="Edit event"
                        >
                          <Pencil className="size-3.5" aria-hidden />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSeatsTarget(event);
                            setSeatsValue('10');
                          }}
                          className="grid size-9 place-items-center rounded-full border border-cream/10 text-cream/50 transition hover:border-cream/30 hover:bg-cream/10 hover:text-cream"
                          aria-label={`Add seats to ${eventName(event)}`}
                          title="Add seats"
                        >
                          <Plus className="size-3.5" aria-hidden />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(event)}
                          className="grid size-9 place-items-center rounded-full border border-ember/20 text-ember/70 transition hover:border-ember/45 hover:bg-ember/10 hover:text-ember"
                          aria-label={`Delete ${eventName(event)}`}
                          title="Delete event"
                        >
                          <Trash2 className="size-3.5" aria-hidden />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          <div ref={formPanelRef} className="scroll-mt-24 xl:sticky xl:top-24 xl:self-start">
            <div className="rounded-[28px] bg-paper p-5 text-ink shadow-lift sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="eyebrow text-ember">
                    {mode === 'edit' ? 'Editing live event' : 'New listing'}
                  </p>
                  <h2 className="mt-2 font-display text-[1.85rem] font-semibold leading-none tracking-[-0.04em]">
                    {mode === 'edit' ? 'Edit event' : 'Create event'}
                  </h2>
                </div>
                {mode === 'edit' ? (
                  <button
                    type="button"
                    onClick={startCreate}
                    className="rounded-full border border-ink/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-ink/45 transition hover:border-ink/30 hover:text-ink"
                  >
                    Create new
                  </button>
                ) : (
                  <span className="grid size-9 place-items-center rounded-full bg-ember/10 text-ember">
                    <Plus className="size-4" aria-hidden />
                  </span>
                )}
              </div>

              {formError ? (
                <div
                  className="mt-4 flex items-start gap-2 rounded-xl border border-ember/25 bg-[#fff1eb] p-3 text-[11px] leading-relaxed text-[#a5381d]"
                  role="alert"
                >
                  <AlertTriangle className="mt-px size-3.5 shrink-0" aria-hidden />
                  {formError}
                </div>
              ) : null}

              <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
                <div>
                  <label htmlFor="event-code" className="field-label">
                    Event code
                  </label>
                  <input
                    id="event-code"
                    type="text"
                    required
                    value={form.eventCode}
                    onChange={(event) => setField('eventCode', event.target.value)}
                    placeholder="RANG-0142"
                    className="field font-mono uppercase"
                  />
                </div>

                <div>
                  <label htmlFor="event-name" className="field-label">
                    Event name
                  </label>
                  <input
                    id="event-name"
                    type="text"
                    required
                    value={form.name}
                    onChange={(event) => setField('name', event.target.value)}
                    placeholder="Midnight Raag"
                    className="field"
                  />
                </div>

                <div>
                  <label htmlFor="event-venue" className="field-label">
                    Venue
                  </label>
                  <input
                    id="event-venue"
                    type="text"
                    required
                    value={form.venue}
                    onChange={(event) => setField('venue', event.target.value)}
                    placeholder="Mehboob Studio, Mumbai"
                    className="field"
                  />
                </div>

                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <label htmlFor="event-description" className="field-label">
                      Description
                    </label>
                    <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink/30">
                      Optional · {form.description.length}/280
                    </span>
                  </div>
                  <textarea
                    id="event-description"
                    rows={2}
                    maxLength={280}
                    value={form.description}
                    onChange={(event) => setField('description', event.target.value)}
                    placeholder="A line about the night, the line-up, the room."
                    className="field resize-none leading-relaxed"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="event-category" className="field-label">
                      Category
                    </label>
                    <select
                      id="event-category"
                      value={form.category}
                      onChange={(event) =>
                        setField('category', event.target.value as EventCategory)
                      }
                      className="field appearance-none"
                    >
                      {EVENT_CATEGORIES.map((category) => (
                        <option key={category} value={category}>
                          {categoryLabel(category)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="event-date" className="field-label">
                      Date & time
                    </label>
                    <input
                      id="event-date"
                      type="datetime-local"
                      required
                      value={form.date}
                      onChange={(event) => setField('date', event.target.value)}
                      className="field px-3 text-[12px]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="event-price" className="field-label">
                      Price (₹)
                    </label>
                    <input
                      id="event-price"
                      type="number"
                      min={0}
                      required
                      value={form.price}
                      onChange={(event) => setField('price', event.target.value)}
                      placeholder="1200"
                      className="field"
                    />
                  </div>
                  <div>
                    <label htmlFor="event-seats" className="field-label">
                      Total seats
                    </label>
                    <input
                      id="event-seats"
                      type="number"
                      min={1}
                      step={1}
                      required
                      value={form.totalSeats}
                      onChange={(event) => setField('totalSeats', event.target.value)}
                      placeholder="120"
                      className="field"
                    />
                  </div>
                </div>

                {mode === 'edit' ? (
                  <p className="text-[10px] leading-relaxed text-ink/40">
                    Changing total seats preserves already-booked seats. It cannot drop
                    below the number of seats sold.
                  </p>
                ) : null}

                <button type="submit" disabled={saving} className="btn btn-primary w-full py-3.5">
                  {saving ? <Spinner /> : null}
                  {saving
                    ? mode === 'edit'
                      ? 'Saving changes…'
                      : 'Publishing…'
                    : mode === 'edit'
                      ? 'Save changes'
                      : 'Publish event'}
                </button>
                {mode === 'edit' ? (
                  <button
                    type="button"
                    onClick={startCreate}
                    className="btn btn-ghost w-full py-2.5 text-xs"
                  >
                    Discard and create new
                  </button>
                ) : null}
              </form>
            </div>
          </div>
        </div>
      </section>

      <Modal
        open={Boolean(seatsTarget)}
        onClose={addingSeats ? () => undefined : () => setSeatsTarget(null)}
        title="Add seats"
        description={
          seatsTarget
            ? `Increase capacity for ${eventName(seatsTarget)}. New seats go on sale immediately.`
            : undefined
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => setSeatsTarget(null)}
              disabled={addingSeats}
              className="btn btn-ghost"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleAddSeats}
              disabled={addingSeats}
              className="btn btn-primary"
            >
              {addingSeats ? <Spinner /> : <Plus className="size-4" aria-hidden />}
              {addingSeats ? 'Adding…' : 'Add seats'}
            </button>
          </>
        }
      >
        <label htmlFor="add-seats" className="field-label">
          Seats to add
        </label>
        <input
          id="add-seats"
          type="number"
          min={1}
          step={1}
          value={seatsValue}
          onChange={(event) => setSeatsValue(event.target.value)}
          className="field"
        />
        {seatsTarget ? (
          <p className="mt-3 text-[11px] text-ink/45">
            Capacity moves from {seatsTarget.totalSeats} to{' '}
            <span className="font-bold text-ink">
              {Number.isInteger(Number(seatsValue)) && Number(seatsValue) > 0
                ? seatsTarget.totalSeats + Number(seatsValue)
                : seatsTarget.totalSeats}
            </span>
            . Available seats move from {seatsTarget.availableSeats} to{' '}
            <span className="font-bold text-ink">
              {Number.isInteger(Number(seatsValue)) && Number(seatsValue) > 0
                ? seatsTarget.availableSeats + Number(seatsValue)
                : seatsTarget.availableSeats}
            </span>
            .
          </p>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this event?"
        message={
          deleteTarget
            ? `${eventName(deleteTarget)} will be removed from every listing. Existing bookings are not automatically cancelled. This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete event"
        cancelLabel="Keep event"
        destructive
        busy={deleting}
        onConfirm={handleDelete}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
      />
    </div>
  );
}
