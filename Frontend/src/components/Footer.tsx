import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { API_URL } from '../lib/api';
import { Logo } from './Logo';

export function Footer() {
  const { isAuthenticated, isAdmin, logout } = useAuth();

  const footerLinks = [
    { label: 'Discover', to: '/' },
    ...(isAuthenticated ? [{ label: 'My bookings', to: '/bookings' }] : []),
    ...(isAdmin ? [{ label: 'Control room', to: '/admin' }] : []),
  ];

  return (
    <footer className="grain mt-auto overflow-hidden bg-ink text-cream">
      <div className="container-page relative z-10 py-14 sm:py-16">
        <div className="grid gap-12 border-b border-cream/10 pb-12 lg:grid-cols-[1.35fr_1fr_1fr_1fr]">
          <div>
            <Logo light />
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-cream/55">
              A quieter way to find loud nights. Discover what&apos;s on, lock in your seats,
              and keep every ticket in one place.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {['Music', 'Theatre', 'Sports', 'Ideas'].map((item) => (
                <span
                  key={item}
                  className="rounded-full border border-cream/15 px-3 py-1 font-mono text-[9px] uppercase tracking-[0.18em] text-cream/50"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>

          <div>
            <p className="eyebrow text-cream/35">Explore</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              {footerLinks.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-cream/65 transition hover:text-saffron"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="eyebrow text-cream/35">Account</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              {isAuthenticated ? (
                <>
                  <li>
                    <Link
                      to="/bookings"
                      className="text-cream/65 transition hover:text-saffron"
                    >
                      My bookings
                    </Link>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={logout}
                      className="text-cream/65 transition hover:text-saffron"
                    >
                      Log out
                    </button>
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <Link
                      to="/login"
                      className="text-cream/65 transition hover:text-saffron"
                    >
                      Sign in
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/register"
                      className="text-cream/65 transition hover:text-saffron"
                    >
                      Create account
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>

          <div>
            <p className="eyebrow text-cream/35">The fine print</p>
            <p className="mt-4 text-sm leading-relaxed text-cream/50">
              Seats update in real time. Cancellations close when the show begins.
            </p>
            <a
              href={API_URL}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-saffron transition hover:text-cream"
            >
              API endpoint
              <ArrowUpRight className="size-3.5" aria-hidden />
            </a>
          </div>
        </div>

        <div className="flex flex-col gap-3 pt-6 text-[11px] text-cream/35 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Rang. Built for the front row.</p>
          <p className="font-mono uppercase tracking-[0.18em]">Live culture · One ticket at a time</p>
        </div>
      </div>

      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-24 -right-24 size-80 rounded-full bg-ember/20 blur-3xl"
      />
    </footer>
  );
}
