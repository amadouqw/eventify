import { Routes, Route, Link } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import EventDetail from './pages/EventDetail.jsx';
import Dashboard from './pages/Dashboard.jsx';
import EventForm from './pages/EventForm.jsx';
import MyEvents from './pages/MyEvents.jsx';

export default function App() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/event/:id" element={<EventDetail />} />
          <Route element={<ProtectedRoute role="participant" />}>
            <Route path="/my-events" element={<MyEvents />} />
          </Route>
          <Route element={<ProtectedRoute role="organizer" />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/dashboard/new" element={<EventForm />} />
            <Route path="/dashboard/edit/:id" element={<EventForm />} />
          </Route>
          <Route path="*" element={
            <div className="py-20 text-center">
              <h1 className="text-2xl font-extrabold">Page introuvable</h1>
              <Link to="/" className="btn-primary mt-4">Retour aux événements</Link>
            </div>
          } />
        </Routes>
      </main>
      <footer className="border-t border-slate-200 py-6 text-center text-sm text-slate-500">
        Eventify, créez et partagez vos événements.
      </footer>
    </div>
  );
}