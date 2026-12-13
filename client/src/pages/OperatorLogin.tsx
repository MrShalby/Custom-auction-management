import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, LockKeyhole } from 'lucide-react';
import { api } from '../lib/api';
import { Brand } from '../components/Brand';

export default function OperatorLogin({
  onLogin,
  initialError = '',
}: {
  onLogin: () => void;
  initialError?: string;
}) {
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(initialError);

  async function signIn(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError('');
    try {
      await api.loginOperator(password);
      onLogin();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign in.');
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f4f6fb] px-4 py-10">
      <div className="w-full max-w-[400px] animate-fade-in-up">
        <div className="mb-8 text-center">
          <Link to="/" className="inline-flex justify-center">
            <Brand dark={false} subtitle="Operator" />
          </Link>
        </div>

        <div className="card p-8 sm:p-9">
          <div className="mb-6 flex justify-center">
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-[#070b18] text-gold">
              <LockKeyhole size={22} />
            </span>
          </div>

          <h1 className="text-center text-2xl font-bold text-slate-900">Operator sign in</h1>
          <p className="mt-2 text-center text-sm leading-relaxed text-slate-500">
            Use the shared password from your server setup to run the auction.
          </p>

          <form onSubmit={signIn} className="mt-7 space-y-4">
            <div>
              <label htmlFor="operator-password" className="mb-1.5 block text-sm font-semibold text-slate-800">
                Password
              </label>
              <input
                id="operator-password"
                type="password"
                name="password"
                autoComplete="current-password"
                required
                autoFocus
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter operator password"
                className="input h-11"
              />
            </div>

            {error && (
              <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                {error}
              </p>
            )}

            <button type="submit" disabled={pending || !password.trim()} className="btn-primary h-11 w-full">
              {pending ? 'Signing in…' : (
                <>
                  Sign in
                  <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>
        </div>

        <div className="mt-6 flex flex-col items-center gap-3 text-center text-sm text-slate-500">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 font-semibold text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft size={15} />
            Back to leagues
          </Link>
          <p>
            Watching only?{' '}
            <Link to="/" className="font-semibold text-blue-700 hover:underline">
              Open spectator view
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}