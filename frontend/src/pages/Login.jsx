import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import { ErrorNote, Field, Loading } from '../components/ui.jsx';
import { useStore } from '../lib/store.jsx';

export default function Login({ register = false }) {
  const { user, ready, signIn } = useStore();
  const { state } = useLocation();
  const [error, setError] = useState(null);
  const [sending, setSending] = useState(false);

  if (!ready) return <Loading />;
  if (user) return <Navigate to={state?.from || (user.role === 'admin' ? '/admin' : '/account')} replace />;

  const submit = async (e) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget));
    setSending(true);
    setError(null);
    try {
      await signIn(register ? '/auth/register' : '/auth/login', body);
    } catch (err) {
      setError(err);
      setSending(false);
    }
  };

  const title = register ? 'Create your account' : 'Log in';
  return (
    <div className="wrap grid items-center gap-12 py-12 md:grid-cols-2 md:py-20">
      <title>{`${title} | Dulora`}</title>
      <img src="/logo.webp" alt="" width="420" height="420" className="mx-auto w-[min(420px,80%)] max-md:hidden" />
      <form onSubmit={submit} className="mx-auto w-full max-w-md space-y-5">
        <h1 className="text-4xl">{title}</h1>
        {state?.from === '/checkout' && <p className="text-muted">You need an account to place an order. Your cart stays as it is.</p>}
        {register && <Field label="Name" name="name" autoComplete="name" required minLength={2} maxLength={80} />}
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field label="Password" name="password" type="password" autoComplete={register ? 'new-password' : 'current-password'}
          required minLength={register ? 8 : undefined} hint={register ? 'At least 8 characters.' : undefined} />
        <ErrorNote error={error} />
        <button className="btn w-full" disabled={sending}>{sending ? 'Please wait…' : register ? 'Create account' : 'Log in'}</button>
        <p className="text-muted">
          {register ? 'Already have an account? ' : 'New to Dulora? '}
          <Link to={register ? '/login' : '/register'} state={state} className="link">{register ? 'Log in' : 'Create an account'}</Link>
        </p>
      </form>
    </div>
  );
}
