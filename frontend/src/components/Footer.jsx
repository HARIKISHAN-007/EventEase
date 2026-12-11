import { Link } from 'react-router-dom';
import { Ticket } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function Footer() {
  const { isAuthenticated } = useAuth();

  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-indigo-600 text-white">
            <Ticket className="h-4 w-4" />
          </span>
          <span className="font-semibold text-slate-900">EventEase</span>
          <span className="text-slate-400">&middot;</span>
          <span>Event Ticket Reservation System</span>
        </div>

        <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-5">
          <Link to="/" className="transition-colors hover:text-indigo-600">
            Home
          </Link>
          <Link to="/events" className="transition-colors hover:text-indigo-600">
            Browse Events
          </Link>
          {isAuthenticated ? (
            <Link to="/my-bookings" className="transition-colors hover:text-indigo-600">
              My Bookings
            </Link>
          ) : (
            <Link to="/login" className="transition-colors hover:text-indigo-600">
              Sign In
            </Link>
          )}
        </nav>
      </div>
    </footer>
  );
}

export default Footer;
