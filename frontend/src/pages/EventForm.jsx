import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CATEGORIES, createEvent, getMyEvent, updateEvent } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { ErrorMsg, Spinner } from '../components/Feedback.jsx';

const empty = { title: '', description: '', location: '', date: '', image: '', category: CATEGORIES[0], capacity: 100, isPublic: true };
const toLocalInput = (iso) => { const d = new Date(iso); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };

export default function EventForm() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(empty);
  const [loading, setLoading] = useState(!!id);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    getMyEvent(id, user).then((e) => setForm({ ...e, date: toLocalInput(e.date) })).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, [id, user]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    const data = { ...form, date: new Date(form.date).toISOString(), capacity: Number(form.capacity) };
    try {
      if (id) await updateEvent(id, data, user); else await createEvent(data, user);
      navigate('/dashboard');
    } catch (err) { setError(err.message); setBusy(false); }
  };

  if (loading) return <Spinner />;

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-6 text-2xl font-extrabold">{id ? 'Modifier l’événement' : 'Créer un événement'}</h1>
      <form onSubmit={submit} className="space-y-4">
        <ErrorMsg>{error}</ErrorMsg>
        <div><label className="label" htmlFor="title">Titre</label>
          <input id="title" required className="input" value={form.title} onChange={set('title')} /></div>
        <div><label className="label" htmlFor="desc">Description</label>
          <textarea id="desc" required rows={5} className="input" value={form.description} onChange={set('description')} /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="loc">Lieu</label>
            <input id="loc" required className="input" value={form.location} onChange={set('location')} /></div>
          <div><label className="label" htmlFor="date">Date et heure</label>
            <input id="date" type="datetime-local" required className="input" value={form.date} onChange={set('date')} /></div>
          <div><label className="label" htmlFor="cat">Catégorie</label>
            <select id="cat" className="input" value={form.category} onChange={set('category')}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
          <div><label className="label" htmlFor="cap">Nombre de places</label>
            <input id="cap" type="number" min={1} required className="input" value={form.capacity} onChange={set('capacity')} /></div>
        </div>
        <div><label className="label" htmlFor="img">Image (lien, facultatif)</label>
          <input id="img" type="url" placeholder="https://…" className="input" value={form.image} onChange={set('image')} /></div>
        <label className="flex items-start gap-3 rounded-md border border-slate-200 p-3 text-sm">
          <input type="checkbox" className="mt-1" checked={!form.isPublic} onChange={(e) => setForm({ ...form, isPublic: !e.target.checked })} />
          <span><span className="font-semibold">Événement privé</span><br />
            <span className="text-slate-500">Il n’apparaît pas dans le catalogue. Seules les personnes connectées qui ont le lien peuvent le consulter et s’inscrire.</span></span>
        </label>
        <div className="flex gap-3">
          <button className="btn-primary" disabled={busy}>{busy ? 'Enregistrement…' : id ? 'Enregistrer les modifications' : 'Publier l’événement'}</button>
          <button type="button" className="btn-ghost" onClick={() => navigate('/dashboard')}>Annuler</button>
        </div>
      </form>
    </div>
  );
}