import { Link } from 'react-router-dom';
import { formatDate } from '../lib/format.js';

export function EventImage({ event, className = '' }) {
  return event.image ? (
    <img src={event.image} alt="" className={`object-cover ${className}`} loading="lazy" />
  ) : (
    <div className={`flex items-center justify-center bg-brand-soft text-3xl font-extrabold text-brand ${className}`} aria-hidden="true">
      {event.title.slice(0, 1)}
    </div>
  );
}

export default function EventCard({ event }) {
  return (
    <Link to={`/event/${event.id}`} className="group block overflow-hidden rounded-lg border border-slate-200 bg-white hover:border-slate-400">
      <EventImage event={event} className="h-40 w-full" />
      <div className="space-y-1 p-4">
        <p className="text-xs font-semibold text-brand">{formatDate(event.date)}</p>
        <h3 className="font-bold leading-snug group-hover:underline">{event.title}</h3>
        <p className="text-sm text-slate-600">{event.location}</p>
        <p className="pt-1 text-xs text-slate-500">{event.category} · {event.registrations} inscrit{event.registrations > 1 ? 's' : ''}</p>
      </div>
    </Link>
  );
}