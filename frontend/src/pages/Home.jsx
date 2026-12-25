import { useEffect, useState } from 'react';
import { listPublicEvents, CATEGORIES } from '../lib/api.js';
import EventCard from '../components/EventCard.jsx';
import { Spinner, Empty, ErrorMsg } from '../components/Feedback.jsx';

export default function Home() {
  const [filters, setFilters] = useState({ location: '', date: '', category: '' });
  const [events, setEvents] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setEvents(null);
    const t = setTimeout(() => listPublicEvents(filters).then(setEvents).catch((e) => setError(e.message)), 200);
    return () => clearTimeout(t);
  }, [filters]);

  const set = (k) => (e) => setFilters({ ...filters, [k]: e.target.value });
  const hasFilter = Object.values(filters).some(Boolean);

  return (
    <>
      <section className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Trouvez votre prochain événement</h1>
        <p className="mt-2 text-slate-600">Conférences, concerts, ateliers et soirées près de chez vous.</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div><label className="label" htmlFor="loc">Lieu</label>
            <input id="loc" className="input" placeholder="Ville" value={filters.location} onChange={set('location')} /></div>
          <div><label className="label" htmlFor="date">Date</label>
            <input id="date" type="date" className="input" value={filters.date} onChange={set('date')} /></div>
          <div><label className="label" htmlFor="cat">Catégorie</label>
            <select id="cat" className="input" value={filters.category} onChange={set('category')}>
              <option value="">Toutes</option>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select></div>
        </div>
      </section>

      <ErrorMsg>{error}</ErrorMsg>
      {!events && !error && <Spinner />}
      {events?.length === 0 && (
        <Empty title="Aucun événement ne correspond à vos critères.">
          {hasFilter && <button className="btn-ghost" onClick={() => setFilters({ location: '', date: '', category: '' })}>Effacer les filtres</button>}
        </Empty>
      )}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {events?.map((e) => <EventCard key={e.id} event={e} />)}
      </div>
    </>
  );
}