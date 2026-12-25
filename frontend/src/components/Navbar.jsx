import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const linkCls = ({ isActive }) =>
  `text-sm font-medium ${isActive ? 'text-brand' : 'text-slate-600 hover:text-slate-900'}`;

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  const links = (
    <>
      <NavLink to="/" end className={linkCls} onClick={close}>Événements</NavLink>
      {user?.role === 'participant' && <NavLink to="/my-events" className={linkCls} onClick={close}>Mes événements</NavLink>}
      {user?.role === 'organizer' && <NavLink to="/dashboard" className={linkCls} onClick={close}>Dashboard</NavLink>}
      {user?.role === 'organizer' && <Link to="/dashboard/new" className="btn-primary" onClick={close}>Créer un événement</Link>}
      {user ? (
        <>
          <span className="text-sm text-slate-500">{user.name}</span>
          <button className="btn-ghost" onClick={() => { logout(); close(); navigate('/'); }}>Se déconnecter</button>
        </>
      ) : (
        <>
          <NavLink to="/login" className={linkCls} onClick={close}>Se connecter</NavLink>
          <Link to="/register" className="btn-primary" onClick={close}>Créer un compte</Link>
        </>
      )}
    </>
  );

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link to="/" className="text-xl font-extrabold tracking-tight text-brand">Eventify</Link>
        <div className="hidden items-center gap-5 md:flex">{links}</div>
        <button className="md:hidden rounded-md p-2 hover:bg-slate-100" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d={open ? 'M6 6l12 12M18 6L6 18' : 'M4 7h16M4 12h16M4 17h16'} /></svg>
        </button>
      </nav>
      {open && <div className="flex flex-col items-start gap-4 border-t border-slate-200 px-4 py-4 md:hidden">{links}</div>}
    </header>
  );
}