import { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, LogOut, Menu, Ticket, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { initials } from '../lib/format';
import { Logo } from './Logo';

export function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    toast.info('You have been signed out. See you at the next show.', 'Signed out');
    navigate('/');
  };

  const links = [
    { to: '/', label: 'Discover', end: true, icon: Ticket },
    ...(isAuthenticated
      ? [{ to: '/bookings', label: 'My bookings', end: false, icon: Ticket }]
      : []),
    ...(isAdmin
      ? [{ to: '/admin', label: 'Control room', end: false, icon: LayoutDashboard }]
      : []),
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-ink/10 bg-cream/85 backdrop-blur-xl">
      <div className="container-page flex h-[72px] items-center justify-between gap-4">
        <Logo onClick={() => setMobileOpen(false)} />

        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {isAuthenticated && user ? (
            <>
              <div className="mr-1 flex items-center gap-2.5 rounded-full border border-ink/10 bg-white/45 py-1.5 pl-1.5 pr-3">
                <span className="grid size-8 place-items-center rounded-full bg-ember font-mono text-[11px] font-semibold text-cream">
                  {initials(user.name)}
                </span>
                <span className="leading-tight">
                  <span className="block max-w-[130px] truncate text-xs font-bold text-ink">
                    {user.name}
                  </span>
                  <span className="block text-[9px] font-semibold uppercase tracking-[0.16em] text-ink/45">
                    {user.role === 'admin' ? 'Admin access' : 'Attendee'}
                  </span>
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="grid size-10 place-items-center rounded-full border border-ink/10 text-ink/60 transition hover:border-ink/25 hover:bg-ink hover:text-cream"
                aria-label="Log out"
                title="Log out"
              >
                <LogOut className="size-4" aria-hidden />
              </button>
            </>
          ) : (
            <>
              <NavLink
                to="/login"
                className="rounded-full px-4 py-2 text-sm font-semibold text-ink/65 transition hover:bg-ink/5 hover:text-ink"
              >
                Sign in
              </NavLink>
              <NavLink
                to="/register"
                className="btn btn-primary px-5 py-2.5 text-[13px]"
              >
                Create account
              </NavLink>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((open) => !open)}
          className="grid size-10 place-items-center rounded-full border border-ink/15 text-ink md:hidden"
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {mobileOpen ? (
        <div className="fixed inset-x-0 top-[72px] z-50 h-[calc(100vh-72px)] overflow-y-auto border-t border-ink/10 bg-cream p-5 md:hidden">
          <nav className="flex flex-col gap-1.5" aria-label="Mobile primary">
            {links.map((link) => {
              const Icon = link.icon;
              return (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.end}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-2xl px-4 py-3.5 text-base font-semibold transition ${
                      isActive ? 'bg-ink text-cream' : 'text-ink/70 hover:bg-ink/5'
                    }`
                  }
                >
                  <Icon className="size-4" aria-hidden />
                  {link.label}
                </NavLink>
              );
            })}
          </nav>

          <div className="mt-6 border-t border-ink/10 pt-6">
            {isAuthenticated && user ? (
              <div className="space-y-4">
                <div className="flex items-center gap-3 rounded-2xl border border-ink/10 bg-white/50 p-4">
                  <span className="grid size-11 place-items-center rounded-full bg-ember font-mono text-xs font-semibold text-cream">
                    {initials(user.name)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold">{user.name}</p>
                    <p className="truncate text-xs text-ink/50">{user.email}</p>
                    <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-ember">
                      {user.role === 'admin' ? 'Admin access' : 'Attendee'}
                    </p>
                  </div>
                </div>
                <button type="button" onClick={handleLogout} className="btn btn-ghost w-full">
                  <LogOut className="size-4" aria-hidden />
                  Log out
                </button>
              </div>
            ) : (
              <div className="grid gap-2.5">
                <NavLink to="/register" className="btn btn-primary w-full">
                  Create account
                </NavLink>
                <NavLink to="/login" className="btn btn-ghost w-full">
                  Sign in
                </NavLink>
              </div>
            )}
          </div>

          <p className="mt-8 font-mono text-[10px] uppercase tracking-[0.2em] text-ink/35">
            Rang · Live events, booked beautifully
          </p>
        </div>
      ) : null}
    </header>
  );
}
