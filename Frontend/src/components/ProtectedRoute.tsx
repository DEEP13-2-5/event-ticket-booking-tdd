import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function RequireAuth({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  return <>{children}</>;
}

export function RequireAdmin({ children }: { children: ReactNode }) {
  const { isAdmin } = useAuth();

  if (!isAdmin) {
    return (
      <section className="container-page flex min-h-[60vh] items-center justify-center py-20">
        <div className="surface max-w-lg p-8 text-center sm:p-12">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-ember/10 text-ember">
            <ShieldAlert className="size-6" aria-hidden />
          </span>
          <p className="eyebrow mt-6 text-ember">403 · Restricted</p>
          <h1 className="mt-3 font-display text-4xl leading-none tracking-[-0.04em]">
            Admin access only.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-ink/55">
            The control room is reserved for event administrators. Sign in with an admin
            account, or head back to discover events.
          </p>
          <Link to="/" className="btn btn-primary mt-7">
            Back to discover
          </Link>
        </div>
      </section>
    );
  }

  return <>{children}</>;
}
