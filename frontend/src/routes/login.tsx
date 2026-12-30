import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, Eye, EyeOff, LoaderCircle, LogIn } from 'lucide-react';
import { PublicLayout, Page, metadata } from '@/components/learnova/common';
import { apiError } from '@/services/api';
import { useDemo } from '@/context/demo';

export const Route = createFileRoute('/login')({
  head: () => metadata('Sign In'),
  component: LoginPage,
});

export function LoginPage() {
  const demo = useDemo();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const justRegistered =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('registered') === '1';

  useEffect(() => {
    if (!demo.authLoading && demo.authenticated) {
      void navigate({ to: '/dashboard', replace: true });
    }
  }, [demo.authLoading, demo.authenticated, navigate]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Please enter both your email and password.');
      return;
    }

    setBusy(true);
    try {
      await demo.login(trimmedEmail, password);
      void navigate({ to: '/dashboard', replace: true });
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
            <span className="eyebrow">STUDENT SIGN IN</span>
            <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
              <LogIn size={24} className="text-primary" /> Welcome back
            </h1>
            <p className="text-sm text-muted-foreground">
              Sign in with your Learnova account to access your dashboard, courses, and certificates.
            </p>
          </div>

          {justRegistered && (
            <div
              role="status"
              className="flex items-center gap-2.5 rounded-lg border border-emerald-300 dark:border-emerald-700/60 bg-emerald-50/80 dark:bg-emerald-950/40 px-3.5 py-2.5 text-xs font-medium text-emerald-900 dark:text-emerald-100"
            >
              <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
              <span>Account created successfully. Please sign in to continue.</span>
            </div>
          )}

          <form className="form" onSubmit={(e) => void submit(e)} noValidate>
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
                  autoComplete="current-password"
                  placeholder="Enter your password"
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

            {error && (
              <div className="form-error" role="alert">
                {error}
              </div>
            )}

            <button className="btn primary full" type="submit" disabled={busy}>
              {busy ? (
                <>
                  <LoaderCircle size={17} className="spin" /> Signing in…
                </>
              ) : (
                <>
                  Sign In <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>

          <p className="text-center text-xs text-muted-foreground pt-2 border-t border-border">
            New to Learnova?{' '}
            <Link to="/register" className="font-semibold text-primary hover:underline">
              Create Account
            </Link>
          </p>
        </div>
      </Page>
    </PublicLayout>
  );
}
