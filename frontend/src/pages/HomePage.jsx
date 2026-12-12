import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  Calendar,
  Cpu,
  Music,
  Palette,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Ticket,
  Trophy,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchEvents } from '../services/api';
import { FALLBACK_EVENT_IMAGE, HERO_EVENT_IMAGE } from '../services/eventImages';
import EventCard from '../components/EventCard';
import LoadingState from '../components/LoadingState';
import AlertBanner from '../components/AlertBanner';

const DISCOVERY_CATEGORIES = [
  { name: 'Technology', icon: Cpu, tint: 'bg-indigo-50 text-indigo-600' },
  { name: 'Music', icon: Music, tint: 'bg-violet-50 text-violet-600' },
  { name: 'Design', icon: Palette, tint: 'bg-sky-50 text-sky-600' },
  { name: 'Business', icon: Briefcase, tint: 'bg-emerald-50 text-emerald-600' },
  { name: 'Workshop', icon: Users, tint: 'bg-amber-50 text-amber-600' },
  { name: 'Sports', icon: Trophy, tint: 'bg-rose-50 text-rose-600' },
];

function HomePage() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [heroSearch, setHeroSearch] = useState('');
  const [heroImg, setHeroImg] = useState(HERO_EVENT_IMAGE);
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

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const query = heroSearch.trim();
    navigate(query ? `/events?search=${encodeURIComponent(query)}` : '/events');
  };

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {/* Hero Banner with Event Photography */}
      <section className="relative overflow-hidden rounded-3xl bg-slate-950 text-white shadow-xl shadow-indigo-950/15">
        <img
          src={heroImg}
          alt="Live event audience"
          onError={() => setHeroImg(FALLBACK_EVENT_IMAGE)}
          className="absolute inset-0 h-full w-full object-cover opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-indigo-950/85 to-violet-900/75" />

        <div className="relative z-10 px-6 py-12 sm:px-10 sm:py-16 lg:px-12 lg:py-20">
          <div className="max-w-2xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/20 px-3.5 py-1.5 text-xs font-semibold text-indigo-200 backdrop-blur-xs">
              <Sparkles className="h-3.5 w-3.5 text-indigo-300" />
              <span>Discover Live Experiences</span>
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-5xl lg:leading-[1.12]">
              Simple, reliable event ticketing with EventEase.
            </h1>

            <p className="mt-4 text-base leading-relaxed text-slate-200 sm:text-lg">
              Explore concerts, tech conferences, workshops, and live experiences. Reserve
              your tickets in seconds with real-time availability.
            </p>

            {/* Prominent Event Search Bar */}
            <form
              onSubmit={handleHeroSearch}
              className="mt-7 flex flex-col gap-2.5 rounded-2xl border border-white/15 bg-white/10 p-2 backdrop-blur-md sm:flex-row sm:items-center"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-300" />
                <input
                  type="text"
                  value={heroSearch}
                  onChange={(e) => setHeroSearch(e.target.value)}
                  placeholder="Search concerts, conferences, workshops..."
                  aria-label="Search events"
                  className="w-full rounded-xl bg-white/10 py-2.5 pr-3 pl-10 text-sm text-white placeholder:text-slate-300 focus:bg-white/15 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 via-violet-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-600/30 transition-all hover:from-indigo-400 hover:to-violet-500"
              >
                <span>Search Events</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to="/events"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 shadow-sm transition-colors hover:bg-indigo-50"
              >
                <span>Browse Events</span>
                <ArrowRight className="h-4 w-4 text-indigo-600" />
              </Link>

              {isAuthenticated ? (
                <Link
                  to="/my-bookings"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur-xs transition-colors hover:bg-white/20"
                >
                  <Ticket className="h-4 w-4 text-indigo-300" />
                  <span>My Bookings</span>
                </Link>
              ) : (
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur-xs transition-colors hover:bg-white/20"
                >
                  <span>Create Account</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Event Categories */}
      <section>
        <div className="mb-5 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              Browse by Category
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Jump directly to events matching your interests.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {DISCOVERY_CATEGORIES.map((category) => {
            const Icon = category.icon;
            return (
              <Link
                key={category.name}
                to={`/events?category=${encodeURIComponent(category.name)}`}
                className="group flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-slate-200/90 bg-white p-4 text-center shadow-xs transition-all hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md"
              >
                <span
                  className={`flex h-10 w-10 items-center justify-center rounded-xl transition-transform group-hover:scale-110 ${category.tint}`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <span className="text-sm font-semibold text-slate-800 group-hover:text-indigo-700">
                  {category.name}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured & Upcoming Events */}
      <section>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Featured &amp; Upcoming Events
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Live schedules with real-time ticket availability.
            </p>
          </div>
          <Link
            to="/events"
            className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            <span>View all events</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <AlertBanner message={eventsError} className="mb-6" />

        {loadingEvents ? (
          <LoadingState message="Loading upcoming events..." minHeightClass="min-h-[220px]" />
        ) : upcomingEvents.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center shadow-xs">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <Calendar className="h-6 w-6" />
            </span>
            <p className="mt-4 text-base font-bold text-slate-900">
              No upcoming events right now
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Check back soon or explore the full event catalog.
            </p>
            {user?.role === 'admin' && (
              <Link
                to="/admin/events?new=1"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:from-indigo-500 hover:to-violet-500"
              >
                <Plus className="h-4 w-4" />
                <span>Add Event</span>
              </Link>
            )}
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
      <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8">
        <h2 className="text-lg font-bold tracking-tight text-slate-900">
          How Ticket Booking Works
        </h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-3">
          <div className="flex items-start gap-3.5 rounded-2xl bg-indigo-50/50 p-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
              <Search className="h-4.5 w-4.5" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-slate-900">1. Discover Events</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Filter upcoming events by title, category, city, or date.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5 rounded-2xl bg-violet-50/50 p-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white shadow-xs">
              <Ticket className="h-4.5 w-4.5" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-slate-900">2. Select Quantity</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Choose the number of tickets from live available inventory.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5 rounded-2xl bg-emerald-50/50 p-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
              <ShieldCheck className="h-4.5 w-4.5" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                3. Instant Confirmation
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Receive your unique Booking ID and manage reservations anytime.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default HomePage;
