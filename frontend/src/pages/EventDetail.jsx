import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { getEvent, isRegistered, registerToEvent, unregisterFromEvent } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { EventImage } from '../components/EventCard.jsx';
import { Spinner, ErrorMsg } from '../components/Feedback.jsx';
import { formatDate } from '../lib/format.js';

export default function EventDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const location = useLocation();
  const [event, setEvent] = useState(null);
  const [registered, setRegistered] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setError(''); setEvent(null);
    getEvent(id, user).then(setEvent).catch((e) => setError(e.message));
    isRegistered(id, user).then(setRegistered);
  }, [id, user]);

  const toggle = async () => {
    setBusy(true); setError('');
    try {
      if (registered) await unregisterFromEvent(id, user); else await registerToEvent(id, user);
      setRegistered(!registered);
      setEvent({ ...event, registrations: event.registrations + (registered ? -1 : 1) });
    } catch (e) { setError(e.message); }
    setBusy(false);
  };

  if (error && !event) return (
    <div className="mx-auto max-w-md py-12 text-center">
      <ErrorMsg>{error}</ErrorMsg>
      {!user && <Link to="/login" state={{ from: location.pathname }} className="btn-primary mt-4">Se connecter</Link>}
    </div>
  );
  if (!event) return <Spinner />;

  const isOwner = user?.id === event.organizerId;
  const full = event.registrations >= event.capacity;

  return (
    <article className="grid gap-8 lg:grid-cols-[1fr_20rem]">
      <div>
        <EventImage event={event} className="h-64 w-full rounded-lg sm:h-80" />
        <div className="mt-6 flex flex-wrap items-center gap-2 text-sm">
          <span className="rounded-full bg-brand-soft px-3 py-1 font-semibold text-brand">{event.category}</span>
          {!event.isPublic && <span className="rounded-full bg-slate-100 px-3 py-1 font-semibold text-slate-700">Privé</span>}
        </div>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight">{event.title}</h1>
        <p className="mt-1 text-sm text-slate-500">Organisé par {event.organizerName}</p>
        <h2 className="mt-8 text-lg font-bold">À propos</h2>
        <p className="mt-2 max-w-prose whitespace-pre-line leading-relaxed text-slate-700">{event.description}</p>
      </div>

      <aside className="h-fit space-y-4 rounded-lg border border-slate-200 p-5 lg:sticky lg:top-24">
        <div><p className="text-xs text-slate-500">Date et heure</p><p className="font-semibold">{formatDate(event.date)}</p></div>
        <div><p className="text-xs text-slate-500">Lieu</p><p className="font-semibold">{event.location}</p></div>
        <div><p className="text-xs text-slate-500">Places</p><p className="font-semibold">{event.registrations} / {event.capacity} inscrits</p></div>
        <ErrorMsg>{error}</ErrorMsg>
        {isOwner ? (
          <Link to={`/dashboard/edit/${event.id}`} className="btn-ghost w-full">Modifier l’événement</Link>
        ) : !user ? (
          <Link to="/login" state={{ from: location.pathname }} className="btn-primary w-full">Se connecter pour s’inscrire</Link>
        ) : user.role === 'organizer' ? (
          <p className="text-sm text-slate-500">Seuls les comptes participants peuvent s’inscrire.</p>
        ) : registered ? (
          <button className="btn-ghost w-full" onClick={toggle} disabled={busy}>Annuler mon inscription</button>
        ) : (
          <button className="btn-primary w-full" onClick={toggle} disabled={busy || full}>{full ? 'Complet' : 'S’inscrire'}</button>
        )}
        {registered && <p className="text-sm font-medium text-green-700">Vous êtes inscrit à cet événement.</p>}
      </aside>
    </article>
  );
}