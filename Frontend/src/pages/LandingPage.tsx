import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  MapPinned,
  Search,
  ShieldCheck,
  Ticket,
  Undo2,
} from 'lucide-react';
import type { EventRecord } from '../types';
import { EventPoster } from '../components/EventPoster';

const showcase: EventRecord[] = [
  {
    _id: 'showcase-1',
    eventCode: 'RNG-0142',
    title: 'Midnight Raag',
    name: 'Midnight Raag',
    venue: 'Mehboob Studio, Mumbai',
    category: 'concert',
    date: '2027-02-14T20:00:00.000Z',
    price: 1200,
    totalSeats: 120,
    availableSeats: 18,
  },
  {
    _id: 'showcase-2',
    eventCode: 'RNG-0089',
    title: 'The Last Encore',
    name: 'The Last Encore',
    venue: 'Prithvi Theatre, Mumbai',
    category: 'theatre',
    date: '2027-03-08T19:30:00.000Z',
    price: 850,
    totalSeats: 80,
    availableSeats: 32,
  },
];

const marqueeItems = [
  'Live music',
  'Theatre',
  'Sport',
  'Big ideas',
  'Comedy',
  'Festivals',
  'Front-row seats',
];

const features = [
  {
    number: '01',
    icon: Search,
    title: 'Find your frequency',
    body: 'Search by name, category, dates and price. No sponsored noise, no endless scroll — just what is actually on.',
    extra: (
      <div className="flex flex-wrap gap-1.5">
        {['Concerts', 'Theatre', 'Sports', 'Ideas'].map((label) => (
          <span
            key={label}
            className="rounded-full border border-ink/10 bg-white/55 px-2.5 py-1 text-[10px] font-semibold text-ink/55"
          >
            {label}
          </span>
        ))}
      </div>
    ),
  },
  {
    number: '02',
    icon: Ticket,
    title: 'Seats that stay honest',
    body: 'Availability is live. The moment you book, your seats are locked atomically — even when the whole city wants the same row.',
    extra: (
      <div>
        <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.14em] text-ink/40">
          <span>Seats remaining</span>
          <span>18 / 120</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink/10">
          <div className="h-full w-[15%] rounded-full bg-ember" />
        </div>
      </div>
    ),
  },
  {
    number: '03',
    icon: Undo2,
    title: 'Plans change. That’s fine.',
    body: 'Cancel a confirmed booking before the doors open and your seats return to the room instantly. No calls, no hold music.',
    extra: (
      <div className="flex items-center justify-between rounded-xl border border-ink/10 bg-white/50 px-3 py-2">
        <span className="text-[11px] font-semibold text-ink/60">Booking status</span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eef3e3] px-2 py-1 text-[9px] font-bold uppercase tracking-[0.12em] text-[#4c6539]">
          <span className="size-1.5 rounded-full bg-[#5f7c45]" />
          Confirmed
        </span>
      </div>
    ),
  },
];

export function LandingPage() {
  return (
    <div>
      <section className="grain relative overflow-hidden border-b border-ink/10">
        <div
          aria-hidden
          className="pointer-events-none absolute -left-24 top-24 size-72 rounded-full bg-saffron/20 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -right-20 top-0 size-96 rounded-full bg-ember/10 blur-3xl"
        />

        <div className="container-page relative z-10 grid items-center gap-14 pb-20 pt-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8 lg:pb-24 lg:pt-20">
          <div className="animate-rise max-w-2xl">
            <p className="eyebrow inline-flex items-center gap-2 text-ink/45">
              <span className="size-1.5 rounded-full bg-ember animate-pulse-soft" />
              Live events across India
            </p>
            <h1 className="mt-6 text-balance font-display text-[clamp(3.35rem,7.6vw,6.8rem)] font-semibold leading-[0.86] tracking-[-0.055em]">
              The city is a stage.
              <span className="mt-1 block font-light italic text-ember">Take your seat.</span>
            </h1>
            <p className="mt-7 max-w-md text-[15px] leading-relaxed text-ink/60 sm:text-base">
              Handpicked gigs, big ideas, sport and stage — with real seats and live
              availability. Rang is the quiet, considered way to book a loud night out.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/register" className="btn btn-primary px-6 py-3.5">
                Start exploring
                <ArrowRight className="size-4" aria-hidden />
              </Link>
              <Link to="/login" className="btn btn-ghost px-6 py-3.5">
                I have an account
              </Link>
            </div>

            <div className="mt-10 flex flex-wrap gap-x-7 gap-y-3 border-t border-ink/10 pt-6">
              {[
                { icon: ShieldCheck, label: 'Live seat counts' },
                { icon: CalendarCheck, label: 'Instant confirmation' },
                { icon: MapPinned, label: 'Venues across India' },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <span
                    key={item.label}
                    className="inline-flex items-center gap-2 text-[11px] font-semibold text-ink/45"
                  >
                    <Icon className="size-3.5 text-ember" aria-hidden />
                    {item.label}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="animate-rise relative mx-auto h-[470px] w-full max-w-[470px] sm:h-[520px] [animation-delay:120ms]">
            <div
              aria-hidden
              className="absolute inset-x-8 bottom-2 h-36 rounded-full bg-ember/15 blur-3xl"
            />
            <div className="absolute right-0 top-4 h-[330px] w-[218px] rotate-[7deg] overflow-hidden rounded-[28px] border border-white/20 shadow-lift sm:h-[360px] sm:w-[235px]">
              <EventPoster event={showcase[1]} compact className="h-full" />
            </div>
            <div className="absolute left-0 top-10 h-[350px] w-[258px] -rotate-[4deg] overflow-hidden rounded-[30px] border border-white/25 shadow-lift sm:h-[390px] sm:w-[286px]">
              <EventPoster event={showcase[0]} className="h-full" />
            </div>

            <div className="animate-rise absolute bottom-0 left-4 z-20 w-[270px] rounded-[26px] border border-ink/10 bg-paper p-5 shadow-lift sm:left-10 sm:w-[300px] [animation-delay:260ms]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="eyebrow text-ember">Next up</p>
                  <p className="mt-1.5 font-display text-xl font-semibold leading-tight tracking-[-0.03em]">
                    Midnight Raag
                  </p>
                </div>
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ink text-cream">
                  <Ticket className="size-4" aria-hidden />
                </span>
              </div>
              <div className="mt-4 flex items-end justify-between border-t border-dashed border-ink/15 pt-4">
                <div>
                  <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink/35">
                    14 Feb · 8:00 PM
                  </p>
                  <p className="mt-1 text-[11px] font-semibold text-ink/55">
                    Mehboob Studio, Mumbai
                  </p>
                </div>
                <p className="font-display text-lg font-semibold tracking-[-0.03em]">₹1,200</p>
              </div>
            </div>

            <div className="absolute right-1 top-0 z-30 grid size-20 rotate-6 place-items-center rounded-full border border-ink/15 bg-cream/95 text-center shadow-card backdrop-blur-sm sm:right-2">
              <div>
                <p className="font-mono text-[8px] uppercase tracking-[0.16em] text-ember">Admit</p>
                <p className="font-display text-2xl font-semibold leading-none">One</p>
                <p className="mt-1 font-mono text-[7px] uppercase tracking-[0.2em] text-ink/40">
                  Rang live
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="overflow-hidden border-b border-ink/10 bg-ink py-3.5 text-cream">
        <div className="flex w-max animate-marquee">
          {[0, 1].map((group) => (
            <div key={group} className="flex shrink-0 items-center" aria-hidden={group === 1}>
              {marqueeItems.map((item) => (
                <span key={`${group}-${item}`} className="flex items-center">
                  <span className="px-7 font-display text-lg italic tracking-[-0.02em] text-cream/75">
                    {item}
                  </span>
                  <span className="size-1.5 rounded-full bg-ember" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <section className="container-page py-16 sm:py-20">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow text-ember">Why Rang</p>
            <h2 className="mt-3 max-w-xl text-balance font-display text-4xl font-semibold leading-[0.95] tracking-[-0.045em] sm:text-5xl">
              Less queue.
              <span className="italic font-light text-ink/50"> More encore.</span>
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-ink/50">
            A box office should feel like the best seat in the house — clear, quick and a
            little bit special.
          </p>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <article
                key={feature.number}
                className="group flex flex-col rounded-[28px] border border-ink/10 bg-paper p-6 transition duration-300 hover:-translate-y-1 hover:border-ink/20 hover:shadow-card sm:p-7"
              >
                <div className="flex items-center justify-between">
                  <span className="grid size-11 place-items-center rounded-full bg-ink text-cream transition group-hover:bg-ember">
                    <Icon className="size-[18px]" aria-hidden />
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink/30">
                    {feature.number}
                  </span>
                </div>
                <h3 className="mt-7 font-display text-[1.7rem] font-semibold leading-tight tracking-[-0.035em]">
                  {feature.title}
                </h3>
                <p className="mt-2.5 flex-1 text-sm leading-relaxed text-ink/55">{feature.body}</p>
                <div className="mt-6 border-t border-ink/10 pt-5">{feature.extra}</div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="grain relative overflow-hidden bg-ink text-cream">
        <div
          aria-hidden
          className="absolute -right-20 -top-20 size-96 rounded-full bg-ember/20 blur-3xl"
        />
        <div className="container-page relative z-10 grid gap-12 py-16 sm:py-20 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
          <div>
            <p className="eyebrow text-saffron">How it works</p>
            <h2 className="mt-4 text-balance font-display text-4xl font-semibold leading-[0.94] tracking-[-0.045em] sm:text-5xl">
              Three taps to the front row.
            </h2>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-cream/50">
              Create an account, pick your night, choose your seats. Your ticket lands in
              your bookings immediately.
            </p>
            <Link to="/register" className="btn btn-light mt-7">
              Create your account
              <ArrowUpRight className="size-4" aria-hidden />
            </Link>
          </div>

          <div className="divide-y divide-cream/10 border-y border-cream/10">
            {[
              {
                number: '01',
                title: 'Make it official',
                body: 'Register in seconds. New accounts are attendee accounts by default.',
              },
              {
                number: '02',
                title: 'Pick the night',
                body: 'Filter by name, category, date or price. Every card shows live seat availability.',
              },
              {
                number: '03',
                title: 'Take your seats',
                body: 'Book in one click. Manage or cancel from My bookings whenever plans shift.',
              },
            ].map((step) => (
              <div key={step.number} className="flex gap-5 py-6 sm:gap-8">
                <span className="font-mono text-[10px] tracking-[0.18em] text-saffron/70">
                  {step.number}
                </span>
                <div>
                  <h3 className="font-display text-2xl font-semibold tracking-[-0.03em]">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-cream/50">{step.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-16 sm:py-20">
        <div className="relative overflow-hidden rounded-[32px] border border-ink/10 bg-saffron px-6 py-12 sm:px-12 sm:py-14">
          <div className="poster-rings pointer-events-none absolute inset-0 opacity-30" aria-hidden />
          <div className="relative z-10 flex flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="eyebrow text-ink/50">The good seats go first</p>
              <h2 className="mt-3 max-w-xl text-balance font-display text-4xl font-semibold leading-[0.94] tracking-[-0.045em] sm:text-5xl">
                Your next great night is already on sale.
              </h2>
            </div>
            <Link to="/register" className="btn btn-primary shrink-0 px-6 py-3.5">
              Find your seats
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
