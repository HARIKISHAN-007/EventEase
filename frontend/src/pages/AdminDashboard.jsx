import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  DollarSign,
  Loader2,
  Plus,
  Settings,
  ShieldCheck,
  Ticket,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import { fetchAdminBookingStats, fetchEvents } from '../services/api';

const formatPrice = (price) => `$${Number(price || 0).toFixed(2)}`;

function AdminDashboard() {
  const [eventStats, setEventStats] = useState({ totalEvents: 0, upcomingEvents: 0 });
  const [bookingStats, setBookingStats] = useState({
    totalBookings: 0,
    confirmedBookings: 0,
    cancelledBookings: 0,
    totalTicketsReserved: 0,
    confirmedRevenue: 0,
    upcomingEventsWithBookings: 0,
  });
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [topEvents, setTopEvents] = useState([]);
  const [recentBookings, setRecentBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const loadOverview = async () => {
      setLoading(true);
      setError('');
      try {
        const [allRes, upcomingRes, adminBookingRes] = await Promise.all([
          fetchEvents({ page: 1, limit: 1 }),
          fetchEvents({ status: 'upcoming', page: 1, limit: 5 }),
          fetchAdminBookingStats(),
        ]);

        if (active) {
          setEventStats({
            totalEvents: allRes.totalEvents ?? 0,
            upcomingEvents: upcomingRes.totalEvents ?? 0,
          });
          setUpcomingEvents(upcomingRes.events || []);

          setBookingStats(
            adminBookingRes.stats || {
              totalBookings: 0,
              confirmedBookings: 0,
              cancelledBookings: 0,
              totalTicketsReserved: 0,
              confirmedRevenue: 0,
              upcomingEventsWithBookings: 0,
            }
          );
          setTopEvents(adminBookingRes.topEvents || []);
          setRecentBookings(adminBookingRes.recentBookings || []);
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Failed to load dashboard overview.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadOverview();
    return () => {
      active = false;
    };
  }, []);

  const kpiCards = [
    {
      label: 'Total Events',
      value: eventStats.totalEvents,
      icon: Calendar,
      iconClass: 'bg-gradient-to-br from-indigo-500 to-blue-600 text-white shadow-sm shadow-indigo-500/20',
    },
    {
      label: 'Upcoming Events',
      value: eventStats.upcomingEvents,
      icon: CalendarCheck,
      iconClass: 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-500/20',
    },
    {
      label: 'Total Reservations',
      value: bookingStats.totalBookings,
      icon: Ticket,
      iconClass: 'bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-sm shadow-violet-500/20',
    },
    {
      label: 'Confirmed Reservations',
      value: bookingStats.confirmedBookings,
      icon: CheckCircle2,
      iconClass: 'bg-gradient-to-br from-emerald-500 to-green-600 text-white shadow-sm shadow-emerald-500/20',
    },
    {
      label: 'Cancelled Reservations',
      value: bookingStats.cancelledBookings,
      icon: XCircle,
      iconClass: 'bg-slate-600 text-white shadow-sm',
    },
    {
      label: 'Confirmed Revenue',
      value: formatPrice(bookingStats.confirmedRevenue),
      icon: DollarSign,
      iconClass: 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-sm shadow-blue-500/20',
    },
  ];

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/20">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Admin Dashboard
            </h1>
            <p className="text-sm text-slate-600">
              Event performance, reservation insights, and management tools
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/admin/events?new=1"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-indigo-600/25 transition-all hover:from-indigo-500 hover:to-violet-500"
          >
            <Plus className="h-4 w-4" />
            <span>Add Event</span>
          </Link>
          <Link
            to="/admin/events"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-2xs hover:bg-slate-50"
          >
            <Settings className="h-4 w-4 text-indigo-600" />
            <span>Manage Events</span>
          </Link>
          <Link
            to="/admin/bookings"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-2xs hover:bg-slate-50"
          >
            <Ticket className="h-4 w-4 text-violet-600" />
            <span>Manage Bookings</span>
          </Link>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="flex min-h-[240px] items-center justify-center">
          <div className="flex items-center gap-2.5 text-sm font-medium text-slate-600">
            <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
            <span>Loading admin insights...</span>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {kpiCards.map((card) => {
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

          <div className="grid gap-8 lg:grid-cols-2">
            {/* Top Events by Confirmed Reservations */}
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-indigo-600" />
                  <h2 className="text-base font-semibold text-slate-900">
                    Top Events by Reservations
                  </h2>
                </div>
                <Link
                  to="/admin/events"
                  className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
                >
                  <span>Manage</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              {topEvents.length === 0 ? (
                <p className="py-6 text-sm text-slate-500">
                  No confirmed ticket reservations yet.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {topEvents.map((ev) => (
                    <li
                      key={ev._id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                    >
                      <div>
                        <p className="font-medium text-slate-900">{ev.title}</p>
                        <p className="text-xs text-slate-500">
                          {ev.venue}, {ev.city} &middot; {ev.bookingCount}{' '}
                          {ev.bookingCount === 1 ? 'booking' : 'bookings'}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-slate-900">
                          {ev.ticketsReserved} tickets
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatPrice(ev.revenue)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Recent Bookings */}
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-4">
                <h2 className="text-base font-semibold text-slate-900">
                  Recent Reservations
                </h2>
                <Link
                  to="/admin/bookings"
                  className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
                >
                  <span>View all</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              {recentBookings.length === 0 ? (
                <p className="py-6 text-sm text-slate-500">
                  No reservations recorded yet.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {recentBookings.map((booking) => {
                    const isConfirmed = booking.status === 'confirmed';
                    return (
                      <li
                        key={booking._id}
                        className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-900">
                            {booking.eventTitle || 'Event unavailable'}
                          </p>
                          <p className="text-xs text-slate-500">
                            <span className="font-mono">{booking.bookingId}</span>{' '}
                            &middot; {booking.customer?.name || 'Customer'} &middot;{' '}
                            {booking.quantity}{' '}
                            {booking.quantity === 1 ? 'ticket' : 'tickets'}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="font-medium text-slate-900">
                            {formatPrice(booking.totalAmount)}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-xs font-medium capitalize ${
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

          {/* Upcoming Schedule */}
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="text-base font-semibold text-slate-900">
                Upcoming Schedule
              </h2>
              <Link
                to="/admin/events"
                className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
              >
                <span>View all events</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {upcomingEvents.length === 0 ? (
              <p className="text-sm text-slate-500">No upcoming events scheduled.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {upcomingEvents.map((event) => (
                  <li
                    key={event._id}
                    className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                  >
                    <div>
                      <p className="font-medium text-slate-900">{event.title}</p>
                      <p className="text-xs text-slate-500">
                        {event.venue}, {event.city} &middot;{' '}
                        {new Date(event.eventDate).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                          timeZone: 'UTC',
                        })}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-slate-600">
                      {event.availableTickets} / {event.totalTickets} available
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

export default AdminDashboard;
