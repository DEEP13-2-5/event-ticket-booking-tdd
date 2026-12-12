import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock, Mail, UserRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { errorMessage } from '../lib/api';
import { AuthShell } from '../components/AuthShell';
import { Spinner } from '../components/Spinner';

export function RegisterPage() {
  const { register, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) return <Navigate to="/" replace />;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError('Use at least 8 characters for your password.');
      return;
    }
    if (password !== confirmPassword) {
      setError('The two passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await register(name.trim(), email.trim(), password);
      toast.success(
        `You’re in, ${user.name.split(' ')[0]}. The listings are waiting.`,
        'Account created',
      );
      navigate('/', { replace: true });
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell>
      <div>
        <p className="eyebrow text-ember">Join the audience</p>
        <h1 className="mt-3 font-display text-[3.2rem] font-semibold leading-[0.9] tracking-[-0.05em] sm:text-6xl">
          Make it official.
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-ink/55">
          One account, every stage. Create yours to book tickets and keep track of the
          nights you have planned.
        </p>

        {error ? (
          <div
            className="mt-6 flex items-start gap-2.5 rounded-2xl border border-ember/25 bg-[#fff1eb] p-3.5 text-xs leading-relaxed text-[#a5381d]"
            role="alert"
          >
            <AlertCircle className="mt-px size-4 shrink-0" aria-hidden />
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          <div>
            <label htmlFor="register-name" className="field-label">
              Full name
            </label>
            <div className="relative">
              <UserRound
                className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-ink/30"
                aria-hidden
              />
              <input
                id="register-name"
                type="text"
                autoComplete="name"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Your name"
                className="field pl-11"
              />
            </div>
          </div>

          <div>
            <label htmlFor="register-email" className="field-label">
              Email address
            </label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-ink/30"
                aria-hidden
              />
              <input
                id="register-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                className="field pl-11"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="register-password" className="field-label">
                Password
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-ink/30"
                  aria-hidden
                />
                <input
                  id="register-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="8+ characters"
                  className="field pl-11 pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-ink/35 transition hover:bg-ink/5 hover:text-ink"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="register-confirm" className="field-label">
                Confirm password
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-ink/30"
                  aria-hidden
                />
                <input
                  id="register-confirm"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Repeat it"
                  className="field pl-11"
                />
              </div>
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn btn-primary w-full py-3.5">
            {submitting ? <Spinner /> : null}
            {submitting ? 'Creating account…' : 'Create my account'}
            {!submitting ? <ArrowRight className="size-4" aria-hidden /> : null}
          </button>
        </form>

        <div className="mt-6 rounded-2xl border border-ink/10 bg-white/45 p-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink/50">
            A note on roles
          </p>
          <p className="mt-1.5 text-[11px] leading-relaxed text-ink/45">
            New sign-ups are attendee accounts. Admin access is provisioned separately by
            the event team and is never available through public registration.
          </p>
        </div>

        <p className="mt-7 text-center text-sm text-ink/50">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-ink underline decoration-ember/50 decoration-2 underline-offset-4 hover:text-ember">
            Sign in
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
