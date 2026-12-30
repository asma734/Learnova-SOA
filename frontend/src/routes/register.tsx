import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, Eye, EyeOff, LoaderCircle, UserPlus } from 'lucide-react';
import { PublicLayout, Page, metadata } from '@/components/learnova/common';
import { apiError } from '@/services/api';
import { useDemo } from '@/context/demo';

export const Route = createFileRoute('/register')({
  head: () => metadata('Create Account'),
  component: RegisterPage,
});

const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

export function RegisterPage() {
  const demo = useDemo();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!demo.authLoading && demo.authenticated) {
      void navigate({ to: '/dashboard', replace: true });
    }
  }, [demo.authLoading, demo.authenticated, navigate]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setError('Password must be at least 8 characters and include at least one letter and one number.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match. Please try again.');
      return;
    }

    setBusy(true);
    try {
      await demo.register(trimmedName, trimmedEmail, password);
      void navigate({ to: '/login', search: { registered: '1' } as never });
    } catch (e) {
      setError(apiError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <PublicLayout>
      <Page className="container py-12 sm:py-16">
        <div className="mx-auto max-w-md panel p-6 sm:p-8 space-y-5">
          <div className="space-y-1.5">
            <span className="eyebrow">JOIN LEARNOVA</span>
            <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
              <UserPlus size={24} className="text-primary" /> Create your account
            </h1>
            <p className="text-sm text-muted-foreground">
              Register as a student to access courses, track progress, and earn verified certificates.
            </p>
          </div>

          <form className="form" onSubmit={(e) => void submit(e)} noValidate>
            <label>
              Full name
              <input
                type="text"
                required
                autoComplete="name"
                placeholder="e.g. Emma Thompson"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>

            <label>
              Email address
              <input
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>

            <label>
              Password
              <div className="password-wrap">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  placeholder="Min. 8 chars, letters & numbers"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </label>

            <label>
              Confirm password
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                placeholder="Re-enter your password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </label>

            {error && (
              <div className="form-error" role="alert">
                {error}
              </div>
            )}

            <button className="btn primary full" type="submit" disabled={busy}>
              {busy ? (
                <>
                  <LoaderCircle size={17} className="spin" /> Creating account…
                </>
              ) : (
                <>
                  Create Account <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>

          <p className="text-center text-xs text-muted-foreground pt-2 border-t border-border">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-primary hover:underline">
              Sign In
            </Link>
          </p>
        </div>
      </Page>
    </PublicLayout>
  );
}
