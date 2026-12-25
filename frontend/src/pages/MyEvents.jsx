import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listMyRegistrations } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import EventCard from '../components/EventCard.jsx';
import { Spinner, Empty } from '../components/Feedback.jsx';
import { isUpcoming } from '../lib/format.js';

export default function MyEvents() {
  const { user } = useAuth();
  const [events, setEvents] = useState(null);
  useEffect(() => { listMyRegistrations(user).then(setEvents); }, [user]);
  if (!events) return <Spinner />;

  const upcoming = events.filter((e) => isUpcoming(e.date));
  const past = events.filter((e) => !isUpcoming(e.date));

  return (
    <>
      <h1 className="mb-6 text-2xl font-extrabold">Mes événements à venir</h1>
      {upcoming.length === 0 ? (
        <Empty title="Vous n’êtes inscrit à aucun événement à venir.">
          <Link to="/" className="btn-primary">Parcourir les événements</Link>
        </Empty>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{upcoming.map((e) => <EventCard key={e.id} event={e} />)}</div>
      )}
      {past.length > 0 && (
        <>
          <h2 className="mb-4 mt-12 text-lg font-bold text-slate-600">Événements passés</h2>
          <div className="grid gap-5 opacity-70 sm:grid-cols-2 lg:grid-cols-3">{past.map((e) => <EventCard key={e.id} event={e} />)}</div>
        </>
      )}
    </>
  );
}