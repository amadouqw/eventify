/**
 * Couche d'accès aux données SIMULÉE (localStorage).
 * Pour brancher un vrai backend, remplacez le corps de chaque fonction
 * par un fetch()/axios vers votre API.
 */
const K = { users: 'ev_users', events: 'ev_events', regs: 'ev_regs', session: 'ev_session' };
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const uid = () => crypto.randomUUID();
const wait = (v) => new Promise((r) => setTimeout(() => r(v), 120));
const fail = (m) => Promise.reject(new Error(m));
const inDays = (n, h = 19) => { const d = new Date(); d.setDate(d.getDate() + n); d.setHours(h, 0, 0, 0); return d.toISOString(); };

export const CATEGORIES = ['Conférence', 'Concert', 'Atelier', 'Soirée', 'Autre'];

function seed() {
  if (read(K.events, null)) return;
  const orga = { id: 'u-demo-orga', name: 'Awa Diop', email: 'orga@eventify.test', password: 'password', role: 'organizer' };
  write(K.users, [orga, { id: 'u-demo-part', name: 'Moussa Ba', email: 'participant@eventify.test', password: 'password', role: 'participant' }]);
  const mk = (title, category, location, days, description, isPublic = true) => ({
    id: uid(), title, category, location, date: inDays(days), description, image: '', isPublic, views: 0, organizerId: orga.id, capacity: 100,
  });
  write(K.events, [
    mk('Dakar Tech Summit', 'Conférence', 'Dakar', 6, 'Une journée de conférences sur le développement web, le cloud et l’IA, avec des intervenants de toute l’Afrique de l’Ouest.'),
    mk('Soirée jazz au bord de l’eau', 'Concert', 'Saint-Louis', 12, 'Trois groupes locaux et une scène ouverte pour terminer la soirée.'),
    mk('Atelier poterie pour débutants', 'Atelier', 'Thiès', 3, 'Modelez votre premier bol avec une céramiste. Matériel fourni.'),
    mk('Anniversaire privé de Fatou', 'Soirée', 'Dakar', 20, 'Sur invitation uniquement.', false),
  ]);
  write(K.regs, []);
}
seed();

const publicUser = ({ password, ...u }) => u;

/* ---------- Auth ---------- */
export async function register({ name, email, password, role }) {
  const users = read(K.users, []);
  if (users.some((u) => u.email.toLowerCase() === email.toLowerCase())) return fail('Cet email est déjà utilisé.');
  if (password.length < 6) return fail('Le mot de passe doit contenir au moins 6 caractères.');
  const user = { id: uid(), name, email, password, role };
  write(K.users, [...users, user]);
  write(K.session, user.id);
  return wait(publicUser(user));
}
export async function login({ email, password }) {
  const u = read(K.users, []).find((x) => x.email.toLowerCase() === email.toLowerCase() && x.password === password);
  if (!u) return fail('Email ou mot de passe incorrect.');
  write(K.session, u.id);
  return wait(publicUser(u));
}
export function logout() { localStorage.removeItem(K.session); }
export function getSessionUser() {
  const id = read(K.session, null);
  const u = read(K.users, []).find((x) => x.id === id);
  return u ? publicUser(u) : null;
}

/* ---------- Événements ---------- */
const withCount = (e) => ({ ...e, registrations: read(K.regs, []).filter((r) => r.eventId === e.id).length });

export async function listPublicEvents({ location = '', date = '', category = '' } = {}) {
  const list = read(K.events, [])
    .filter((e) => e.isPublic)
    .filter((e) => !location || e.location.toLowerCase().includes(location.toLowerCase()))
    .filter((e) => !category || e.category === category)
    .filter((e) => !date || e.date.slice(0, 10) === date)
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .map(withCount);
  return wait(list);
}

export async function getEvent(id, viewer) {
  const events = read(K.events, []);
  const e = events.find((x) => x.id === id);
  if (!e) return fail('Événement introuvable.');
  const isOwner = viewer?.id === e.organizerId;
  if (!e.isPublic && !viewer) return fail('Cet événement est privé. Connectez-vous pour y accéder.');
  if (!isOwner) { e.views += 1; write(K.events, events); } // compteur de vues
  const organizer = read(K.users, []).find((u) => u.id === e.organizerId);
  return wait({ ...withCount(e), organizerName: organizer?.name ?? 'Organisateur' });
}

export async function getMyEvent(id, user) {
  const e = read(K.events, []).find((x) => x.id === id && x.organizerId === user.id);
  return e ? wait(e) : fail('Événement introuvable.');
}
export async function createEvent(data, user) {
  if (user.role !== 'organizer') return fail('Réservé aux organisateurs.');
  const e = { ...data, id: uid(), views: 0, organizerId: user.id };
  write(K.events, [...read(K.events, []), e]);
  return wait(e);
}
export async function updateEvent(id, data, user) {
  const events = read(K.events, []);
  const i = events.findIndex((x) => x.id === id && x.organizerId === user.id);
  if (i < 0) return fail('Modification non autorisée.');
  events[i] = { ...events[i], ...data };
  write(K.events, events);
  return wait(events[i]);
}
export async function deleteEvent(id, user) {
  const events = read(K.events, []);
  if (!events.some((x) => x.id === id && x.organizerId === user.id)) return fail('Suppression non autorisée.');
  write(K.events, events.filter((x) => x.id !== id));
  write(K.regs, read(K.regs, []).filter((r) => r.eventId !== id));
  return wait(true);
}
export async function listOrganizerEvents(user) {
  return wait(read(K.events, []).filter((e) => e.organizerId === user.id).map(withCount).sort((a, b) => new Date(a.date) - new Date(b.date)));
}

/* ---------- Inscriptions ---------- */
export async function isRegistered(eventId, user) {
  return wait(!!user && read(K.regs, []).some((r) => r.eventId === eventId && r.userId === user.id));
}
export async function registerToEvent(eventId, user) {
  const regs = read(K.regs, []);
  if (regs.some((r) => r.eventId === eventId && r.userId === user.id)) return fail('Vous êtes déjà inscrit.');
  const e = read(K.events, []).find((x) => x.id === eventId);
  if (e && regs.filter((r) => r.eventId === eventId).length >= e.capacity) return fail('Cet événement est complet.');
  write(K.regs, [...regs, { id: uid(), eventId, userId: user.id, createdAt: new Date().toISOString() }]);
  return wait(true);
}
export async function unregisterFromEvent(eventId, user) {
  write(K.regs, read(K.regs, []).filter((r) => !(r.eventId === eventId && r.userId === user.id)));
  return wait(true);
}
export async function listMyRegistrations(user) {
  const ids = read(K.regs, []).filter((r) => r.userId === user.id).map((r) => r.eventId);
  return wait(read(K.events, []).filter((e) => ids.includes(e.id)).map(withCount).sort((a, b) => new Date(a.date) - new Date(b.date)));
}
export async function listParticipants(eventId, user) {
  const e = read(K.events, []).find((x) => x.id === eventId && x.organizerId === user.id);
  if (!e) return fail('Accès refusé.');
  const users = read(K.users, []);
  return wait(read(K.regs, []).filter((r) => r.eventId === eventId).map((r) => {
    const u = users.find((x) => x.id === r.userId);
    return { id: r.id, name: u?.name ?? '?', email: u?.email ?? '?', createdAt: r.createdAt };
  }));
}