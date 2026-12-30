import { useState } from 'react';
import { ErrorNote, Field } from '../../components/ui.jsx';
import { useStore } from '../../lib/store.jsx';

const EMPTY = { currentPassword: '', newPassword: '', repeat: '' };

export default function LoginDetails() {
  const { user, changeLogin, notify } = useStore();
  const [email, setEmail] = useState(user.email);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const text = (key) => ({ type: 'password', value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });

  const save = async (e) => {
    e.preventDefault();
    setError(null);
    if (form.newPassword !== form.repeat) return setError('The two new passwords are not the same.');
    setBusy(true);
    try {
      await changeLogin({ email, currentPassword: form.currentPassword, newPassword: form.newPassword || undefined });
      setForm(EMPTY);
      notify('Login details saved.');
    } catch (err) {
      setError(err);
    }
    return setBusy(false);
  };

  return (
    <>
      <title>Login details | Dulora admin</title>
      <h1 className="mb-8 text-4xl">Login details</h1>
      <form onSubmit={save} className="max-w-md space-y-5">
        <Field label="Email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field label="New password" autoComplete="new-password" minLength={8} hint="At least 8 characters. Leave empty to keep the old one." {...text('newPassword')} />
        <Field label="New password again" autoComplete="new-password" required={!!form.newPassword} {...text('repeat')} />
        <Field label="Current password" autoComplete="current-password" required hint="To make sure it is you." {...text('currentPassword')} />
        <ErrorNote error={error} />
        <button className="btn" disabled={busy}>{busy ? 'Please wait…' : 'Save'}</button>
        <p className="text-sm text-muted">Saving logs out every other phone and computer.</p>
      </form>
    </>
  );
}
