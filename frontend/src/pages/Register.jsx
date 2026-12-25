import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { ErrorMsg } from '../components/Feedback.jsx';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'participant' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try { await register(form); navigate(form.role === 'organizer' ? '/dashboard' : '/'); }
    catch (err) { setError(err.message); setBusy(false); }
  };

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="mb-6 text-2xl font-extrabold">Créer un compte</h1>
      <form onSubmit={submit} className="space-y-4">
        <ErrorMsg>{error}</ErrorMsg>
        <div><label className="label" htmlFor="name">Nom complet</label>
          <input id="name" required className="input" value={form.name} onChange={set('name')} /></div>
        <div><label className="label" htmlFor="email">Email</label>
          <input id="email" type="email" required className="input" value={form.email} onChange={set('email')} /></div>
        <div><label className="label" htmlFor="pw">Mot de passe (6 caractères minimum)</label>
          <input id="pw" type="password" required minLength={6} className="input" value={form.password} onChange={set('password')} /></div>
        <fieldset>
          <legend className="label">Je souhaite…</legend>
          <div className="grid grid-cols-2 gap-3">
            {[['participant', 'Participer à des événements'], ['organizer', 'Organiser des événements']].map(([v, t]) => (
              <label key={v} className={`cursor-pointer rounded-md border p-3 text-sm ${form.role === v ? 'border-brand bg-brand-soft' : 'border-slate-300'}`}>
                <input type="radio" name="role" value={v} checked={form.role === v} onChange={set('role')} className="sr-only" />{t}
              </label>
            ))}
          </div>
        </fieldset>
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Création…' : 'Créer mon compte'}</button>
      </form>
      <p className="mt-4 text-sm text-slate-600">Déjà inscrit ? <Link to="/login" className="font-semibold text-brand">Se connecter</Link></p>
    </div>
  );
}