import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { apiErrorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export default function AdminLoginPage() {
  const { login, isAuthenticated, checking } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/admin';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!checking && isAuthenticated) {
    return <Navigate to={from} replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both your admin email and password.');
      return;
    }
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(apiErrorMessage(err, 'Login failed. Please check your credentials.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-surface flex flex-col justify-center py-12 px-gutter-md sm:px-gutter-xl relative overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute -top-32 -left-32 w-96 h-96 rounded-full bg-primary-container/60 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-secondary-container/50 blur-3xl" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="flex flex-col items-center text-center mb-gutter-lg">
          <Link to="/" className="inline-flex flex-col items-center">
            <img src="/logo/logo-full.png" alt="Big Man Shoes — Stride With Pride" className="h-28 w-auto object-contain" />
          </Link>
          <span className="mt-gutter-md inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">
            <span className="material-symbols-outlined text-[14px]">shield_lock</span>
            ADMINISTRATOR PORTAL
          </span>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant rounded-lg shadow-sm p-gutter-lg sm:p-8">
          <h1 className="font-headline text-headline-sm text-on-surface">Sign in to Admin</h1>
          <p className="font-body text-body-md text-on-surface-variant mt-1 mb-gutter-lg">
            Manage products, stock, orders, wallet payment verification and customer messages.
          </p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
            <div>
              <label htmlFor="admin-email" className="block font-label text-label-sm text-on-surface mb-1.5">
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@bigmanshoes.pk"
                className="w-full rounded border border-outline-variant bg-surface px-3.5 py-2.5 font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block font-label text-label-sm text-on-surface mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="w-full rounded border border-outline-variant bg-surface px-3.5 py-2.5 pr-11 font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-primary p-1"
                >
                  <span className="material-symbols-outlined text-[20px]">{showPassword ? 'visibility_off' : 'visibility'}</span>
                </button>
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-error rounded px-gutter-sm py-2.5 font-body text-body-md flex items-start gap-2">
                <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5">error</span>
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-primary text-on-primary py-3 rounded font-body text-label-lg hover:bg-secondary transition-colors disabled:opacity-60 flex items-center justify-center gap-2 mt-1"
            >
              {submitting && <span className="material-symbols-outlined animate-spin text-[18px]">progress_activity</span>}
              {submitting ? 'Signing in...' : 'Sign In to Dashboard'}
            </button>
          </form>
        </div>

        <div className="mt-gutter-lg text-center">
          <Link to="/" className="inline-flex items-center gap-1.5 font-label text-label-md text-on-surface-variant hover:text-primary transition-colors">
            <span className="material-symbols-outlined text-[16px]">arrow_back</span>
            Back to Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
