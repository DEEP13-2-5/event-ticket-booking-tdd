import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Ticket } from 'lucide-react';
import { Logo } from './Logo';

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="container-page py-6 sm:py-10">
      <div className="grid min-h-[calc(100vh-8rem)] overflow-hidden rounded-[32px] border border-ink/10 bg-paper shadow-lift lg:grid-cols-[0.92fr_1.08fr]">
        <aside className="grain relative hidden flex-col justify-between overflow-hidden bg-ink p-10 text-cream lg:flex">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-20 top-20 size-72 rounded-full bg-ember/25 blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -left-24 bottom-0 size-80 rounded-full bg-saffron/10 blur-3xl"
          />

          <div className="relative z-10">
            <Logo light />
          </div>

          <div className="relative z-10">
            <p className="eyebrow text-saffron">The front row is waiting</p>
            <h1 className="mt-4 font-display text-6xl font-semibold leading-[0.88] tracking-[-0.05em]">
              Good seats.
              <span className="block font-light italic text-cream/55">Better nights.</span>
            </h1>
            <p className="mt-6 max-w-sm text-sm leading-relaxed text-cream/45">
              One account for every stage in the city. Your tickets, your bookings and
              your next great night — all in one place.
            </p>

            <div className="relative mt-10 max-w-sm">
              <div
                aria-hidden
                className="absolute inset-0 rotate-2 rounded-2xl border border-cream/10"
              />
              <div className="relative rounded-2xl border border-cream/15 bg-cream/[0.045] p-5 backdrop-blur-sm">
                <div className="flex items-center justify-between font-mono text-[8px] uppercase tracking-[0.2em] text-cream/40">
                  <span>Rang · Admit one</span>
                  <Ticket className="size-3.5 text-saffron" aria-hidden />
                </div>
                <p className="mt-7 font-display text-[1.65rem] font-semibold leading-tight tracking-[-0.03em]">
                  A night worth dressing up for.
                </p>
                <div className="mt-6 flex items-end justify-between border-t border-dashed border-cream/15 pt-4">
                  <div>
                    <p className="font-mono text-[7px] uppercase tracking-[0.18em] text-cream/30">
                      Seat
                    </p>
                    <p className="mt-1 text-xs font-semibold text-cream/70">Front row</p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-[7px] uppercase tracking-[0.18em] text-cream/30">
                      Entry
                    </p>
                    <p className="mt-1 text-xs font-semibold text-cream/70">One good night</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="relative z-10 flex items-center justify-between font-mono text-[8px] uppercase tracking-[0.18em] text-cream/25">
            <span>Live culture</span>
            <span>Since 2026</span>
          </div>
        </aside>

        <section className="relative flex flex-col p-6 sm:p-10 lg:p-14">
          <div className="flex items-center justify-between lg:hidden">
            <Logo />
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink/45 hover:text-ink"
            >
              <ArrowLeft className="size-3.5" aria-hidden />
              Home
            </Link>
          </div>
          <div className="flex flex-1 items-center justify-center">
            <div className="w-full max-w-[420px] py-8 sm:py-10">{children}</div>
          </div>
          <p className="text-center font-mono text-[8px] uppercase tracking-[0.18em] text-ink/25 lg:text-right">
            Secure sign-in · JWT protected
          </p>
        </section>
      </div>
    </div>
  );
}
