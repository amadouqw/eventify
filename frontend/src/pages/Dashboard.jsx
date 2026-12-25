import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listOrganizerEvents, deleteEvent, listParticipants } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Spinner, Empty, ErrorMsg } from '../components/Feedback.jsx';
import { formatShort, downloadCsv } from '../lib/format.js';

const Stat = ({ label, value }) => (
  <div className="rounded-lg border border-slate-200 p-4">
    <p className="text-2xl font-extrabold">{value}</p>
    <p className="text-sm text-slate-500">{label}</p>
  </div>
);

export default function Dashboard() {
  const { user } = useAuth();
  const [events, setEvents] = useState(null);
  const [selected, setSelected] = useState(null); // { event, participants }
  const [error, setError] = useState('');

  const load = () => listOrganizerEvents(user).then(setEvents).catch((e) => setError(e.message));
  useEffect(() => { load(); }, [user]);

  const showParticipants = async (event) => {
    try { setSelected({ event, participants: await listParticipants(event.id, user) }); }
    catch (e) { setError(e.message); }
  };
  const remove = async (event) => {
    if (!window.confirm(`Supprimer « ${event.title} » ? Les inscriptions seront aussi supprimées.`)) return;
    try { await deleteEvent(event.id, user); if (selected?.event.id === event.id) setSelected(null); load(); }
    catch (e) { setError(e.message); }
  };
  const exportCsv = () =>
    downloadCsv(`participants-${selected.event.title.replace(/\W+/g, '-').toLowerCase()}.csv`, [
      ['Nom', 'Email', 'Inscrit le'],
      ...selected.participants.map((p) => [p.name, p.email, new Date(p.createdAt).toLocaleString('fr-FR')]),
    ]);

  if (!events) return <Spinner />;
  const totalViews = events.reduce((s, e) => s + e.views, 0);
  const totalRegs = events.reduce((s, e) => s + e.registrations, 0);

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">Dashboard</h1>
        <Link to="/dashboard/new" className="btn-primary">Créer un événement</Link>
      </div>
      <ErrorMsg>{error}</ErrorMsg>

      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <Stat label="Événements" value={events.length} />
        <Stat label="Vues" value={totalViews} />
        <Stat label="Inscriptions" value={totalRegs} />
      </div>

      {events.length === 0 ? (
        <Empty title="Vous n’avez pas encore créé d’événement.">
          <Link to="/dashboard/new" className="btn-primary">Créer mon premier événement</Link>
        </Empty>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr><th className="p-3">Événement</th><th className="p-3">Date</th><th className="p-3">Visibilité</th>
                <th className="p-3 text-right">Vues</th><th className="p-3 text-right">Inscrits</th><th className="p-3" /></tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {events.map((e) => (
                <tr key={e.id} className={selected?.event.id === e.id ? 'bg-brand-soft' : ''}>
                  <td className="p-3 font-semibold"><Link to={`/event/${e.id}`} className="hover:underline">{e.title}</Link></td>
                  <td className="p-3">{formatShort(e.date)}</td>
                  <td className="p-3">{e.isPublic ? 'Public' : 'Privé'}</td>
                  <td className="p-3 text-right">{e.views}</td>
                  <td className="p-3 text-right">{e.registrations}</td>
                  <td className="space-x-2 p-3 text-right whitespace-nowrap">
                    <button className="btn-ghost !px-2 !py-1" onClick={() => showParticipants(e)}>Participants</button>
                    <Link to={`/dashboard/edit/${e.id}`} className="btn-ghost !px-2 !py-1">Modifier</Link>
                    <button className="btn-danger !px-2 !py-1" onClick={() => remove(e)}>Supprimer</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <section className="mt-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold">Participants · {selected.event.title}</h2>
            {selected.participants.length > 0 && <button className="btn-ghost" onClick={exportCsv}>Exporter en CSV</button>}
          </div>
          {selected.participants.length === 0 ? (
            <p className="text-sm text-slate-500">Personne ne s’est encore inscrit à cet événement.</p>
          ) : (
            <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 text-sm">
              {selected.participants.map((p) => (
                <li key={p.id} className="flex flex-wrap justify-between gap-2 p-3">
                  <span className="font-semibold">{p.name}</span>
                  <span className="text-slate-600">{p.email}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </>
  );
}