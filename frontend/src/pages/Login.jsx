import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { ErrorMsg } from '../components/Feedback.jsx';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const from = useLocation().state?.from || '/';
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try { await login(form); navigate(from, { replace: true }); }
    catch (err) { setError(err.message); setBusy(false); }
  };

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="mb-6 text-2xl font-extrabold">Se connecter</h1>
      <form onSubmit={submit} className="space-y-4">
        <ErrorMsg>{error}</ErrorMsg>
        <div><label className="label" htmlFor="email">Email</label>
          <input id="email" type="email" required className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
        <div><label className="label" htmlFor="pw">Mot de passe</label>
          <input id="pw" type="password" required className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Connexion…' : 'Se connecter'}</button>
      </form>
      <p className="mt-4 text-sm text-slate-600">Pas encore de compte ? <Link to="/register" className="font-semibold text-brand">Créer un compte</Link></p>
      <p className="mt-6 rounded-md bg-slate-50 p-3 text-xs text-slate-500">
        Comptes de démo (mot de passe : password) : orga@eventify.test · participant@eventify.test
      </p>
    </div>
  );
}