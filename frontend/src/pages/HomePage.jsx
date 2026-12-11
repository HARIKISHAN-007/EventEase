import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  Search,
  ShieldCheck,
  Tag,
  Ticket,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchEvents } from '../services/api';
import EventCard from '../components/EventCard';
import LoadingState from '../components/LoadingState';
import AlertBanner from '../components/AlertBanner';

const DISCOVERY_CATEGORIES = [
  'Technology',
  'Music',
  'Design',
  'Business',
  'Workshop',
  'Sports',
];

function HomePage() {
  const { isAuthenticated } = useAuth();
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [eventsError, setEventsError] = useState('');

  useEffect(() => {
    let active = true;

    const loadUpcoming = async () => {
      setLoadingEvents(true);
      setEventsError('');
      try {
        const data = await fetchEvents({ status: 'upcoming', page: 1, limit: 3 });
        if (active) {
          setUpcomingEvents(data.events || []);
        }
      } catch (err) {
        if (active) {
          setEventsError(err.response?.data?.message || 'Unable to load upcoming events.');
        }
      } finally {
        if (active) {
          setLoadingEvents(false);
        }
      }
    };

    loadUpcoming();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="max-w-2xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-medium text-slate-600">
              <Ticket className="h-3.5 w-3.5 text-indigo-600" />
              <span>Event Ticket Reservation Platform</span>
            </div>

            <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
              Simple, reliable event ticketing with EventEase.
            </h1>

            <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
              Discover upcoming conferences, workshops, and live performances. Reserve
              your tickets in seconds with real-time availability and instant confirmation.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/events"
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
              >
                <span>Browse Events</span>
                <ArrowRight className="h-4 w-4" />
              </Link>

              {isAuthenticated ? (
                <Link
                  to="/my-bookings"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                >
                  <Ticket className="h-4 w-4" />
                  <span>My Bookings</span>
                </Link>
              ) : (
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                >
                  <span>Create Account</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Featured Upcoming Events */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
              Upcoming Events
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Live schedules with real-time ticket availability.
            </p>
          </div>
          <Link
            to="/events"
            className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
          >
            <span>View all events</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <AlertBanner message={eventsError} className="mb-6" />

        {loadingEvents ? (
          <LoadingState message="Loading upcoming events..." minHeightClass="min-h-[200px]" />
        ) : upcomingEvents.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <Calendar className="mx-auto h-9 w-9 text-slate-400" />
            <p className="mt-3 text-sm font-semibold text-slate-900">
              No upcoming events right now
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Check back soon or browse the full event catalog.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {upcomingEvents.map((event) => (
              <EventCard key={event._id} event={event} />
            ))}
          </div>
        )}
      </section>

      {/* How It Works */}
      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            How Ticket Booking Works
          </h2>
          <div className="mt-6 grid gap-8 sm:grid-cols-3">
            <div className="flex items-start gap-3.5">
              <Search className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  1. Discover Events
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Filter upcoming events by title, category, city, or date.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <Ticket className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  2. Select Quantity
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Choose the number of tickets from live available inventory.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  3. Instant Confirmation
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Receive your unique Booking ID and manage reservations anytime.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Category Discovery */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Explore by Category
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Jump directly to events matching your interests.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {DISCOVERY_CATEGORIES.map((category) => (
              <Link
                key={category}
                to={`/events?category=${encodeURIComponent(category)}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-indigo-300 hover:text-indigo-600"
              >
                <Tag className="h-3.5 w-3.5 text-indigo-600" />
                <span>{category}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

export default HomePage;
