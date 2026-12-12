import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Eye,
  LayoutDashboard,
  Loader2,
  MapPin,
  RefreshCw,
  Ticket,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchUserDashboard } from '../services/api';

const formatEventDate = (dateStr) => {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
};

const formatActivityDate = (dateStr) => {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

const formatPrice = (price) => {
  if (Number(price) === 0) return 'Free';
  return `$${Number(price).toFixed(2)}`;
};

function UserDashboard() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState({
    stats: {
      totalBookings: 0,
      confirmedBookings: 0,
      cancelledBookings: 0,
      upcomingEvents: 0,
    },
    upcomingBookings: [],
    recentBookings: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchUserDashboard();
      setDashboard({
        stats: data.stats || {
          totalBookings: 0,
          confirmedBookings: 0,
          cancelledBookings: 0,
          upcomingEvents: 0,
        },
        upcomingBookings: data.upcomingBookings || [],
        recentBookings: data.recentBookings || [],
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load your dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const { stats, upcomingBookings, recentBookings } = dashboard;

  const statCards = [
    {
      label: 'Total Bookings',
      value: stats.totalBookings,
      icon: Ticket,
      iconClass: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Confirmed Bookings',
      value: stats.confirmedBookings,
      icon: CheckCircle2,
      iconClass: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Cancelled Bookings',
      value: stats.cancelledBookings,
      icon: XCircle,
      iconClass: 'bg-slate-100 text-slate-600',
    },
    {
      label: 'Upcoming Events',
      value: stats.upcomingEvents,
      icon: CalendarCheck,
      iconClass: 'bg-indigo-50 text-indigo-600',
    },
  ];

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <LayoutDashboard className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Welcome back, {user?.name}
            </h1>
            <p className="text-sm text-slate-600">
              Summary of your ticket reservations and upcoming events
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/events"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            <Calendar className="h-4 w-4" />
            <span>Browse Events</span>
          </Link>
          <Link
            to="/my-bookings"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Ticket className="h-4 w-4" />
            <span>My Bookings</span>
          </Link>
          <button
            type="button"
            onClick={loadDashboard}
            disabled={loading}
            aria-label="Refresh dashboard"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-6 flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadDashboard}
            className="shrink-0 font-medium underline hover:text-red-800"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex min-h-[280px] items-center justify-center">
          <div className="flex items-center gap-2.5 text-sm font-medium text-slate-600">
            <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
            <span>Loading your dashboard...</span>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Statistics Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {statCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-600">
                      {card.label}
                    </span>
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.iconClass}`}
                    >
                      <Icon className="h-4.5 w-4.5" />
                    </span>
                  </div>
                  <p className="mt-3 text-3xl font-bold tabular-nums text-slate-900">
                    {card.value}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="grid gap-8 lg:grid-cols-5">
            {/* Upcoming Confirmed Bookings */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs lg:col-span-3">
              <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
                <h2 className="text-base font-semibold text-slate-900">
                  Upcoming Bookings
                </h2>
                <Link
                  to="/events"
                  className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
                >
                  <span>Find events</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              {upcomingBookings.length === 0 ? (
                <div className="py-10 text-center">
                  <CalendarCheck className="mx-auto h-9 w-9 text-slate-300" />
                  <p className="mt-3 text-sm font-medium text-slate-900">
                    No upcoming bookings
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    Browse upcoming events to reserve tickets.
                  </p>
                  <Link
                    to="/events"
                    className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                  >
                    <span>Browse Events</span>
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {upcomingBookings.map((booking) => (
                    <div
                      key={booking._id}
                      className="flex flex-col justify-between gap-3 rounded-lg border border-slate-200 p-4 sm:flex-row sm:items-center"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-indigo-600">
                            {booking.bookingId}
                          </span>
                          <span className="text-xs text-slate-400">&middot;</span>
                          <span className="text-xs font-medium text-slate-600">
                            {booking.quantity}{' '}
                            {booking.quantity === 1 ? 'ticket' : 'tickets'} &middot;{' '}
                            {formatPrice(booking.totalAmount)}
                          </span>
                        </div>

                        <h3 className="text-base font-semibold text-slate-900">
                          {booking.eventTitle}
                        </h3>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5 text-slate-400" />
                            <span>{formatEventDate(booking.eventDate)}</span>
                          </span>
                          {booking.event?.startTime && (
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5 text-slate-400" />
                              <span>{booking.event.startTime}</span>
                            </span>
                          )}
                          {booking.eventVenue && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5 text-slate-400" />
                              <span>
                                {booking.eventVenue}
                                {booking.event?.city ? `, ${booking.event.city}` : ''}
                              </span>
                            </span>
                          )}
                        </div>
                      </div>

                      <Link
                        to={`/bookings/${booking._id}`}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>View Details</span>
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Activity */}
            <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-2">
              <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
                <h2 className="text-base font-semibold text-slate-900">
                  Recent Activity
                </h2>
                <Link
                  to="/my-bookings"
                  className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
                >
                  <span>View all</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              {recentBookings.length === 0 ? (
                <div className="py-10 text-center">
                  <Ticket className="mx-auto h-9 w-9 text-slate-300" />
                  <p className="mt-3 text-sm font-medium text-slate-900">
                    No booking activity yet
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    Your recent reservations and cancellations will appear here.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {recentBookings.map((booking) => {
                    const isConfirmed = booking.status === 'confirmed';
                    return (
                      <li key={booking._id} className="py-3.5 first:pt-0 last:pb-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <Link
                              to={`/bookings/${booking._id}`}
                              className="block truncate text-sm font-medium text-slate-900 hover:text-indigo-600"
                            >
                              {booking.eventTitle || 'Event unavailable'}
                            </Link>
                            <p className="mt-0.5 text-xs text-slate-500">
                              <span className="font-mono">{booking.bookingId}</span>{' '}
                              &middot; {booking.quantity}{' '}
                              {booking.quantity === 1 ? 'ticket' : 'tickets'} &middot;{' '}
                              {formatActivityDate(booking.createdAt)}
                            </p>
                          </div>

                          <span
                            className={`shrink-0 rounded-full border px-2 py-0.5 text-xs font-medium capitalize ${
                              isConfirmed
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                : 'border-slate-200 bg-slate-100 text-slate-600'
                            }`}
                          >
                            {booking.status}
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default UserDashboard;
