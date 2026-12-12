import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Eye,
  Filter,
  Loader2,
  Search,
  Ticket,
  X,
} from 'lucide-react';
import { fetchAdminBookings, fetchEvents } from '../services/api';

const formatDate = (dateStr) => {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
};

const formatTimestamp = (dateStr) => {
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

function ManageBookings() {
  const [bookings, setBookings] = useState([]);
  const [eventOptions, setEventOptions] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalBookings, setTotalBookings] = useState(0);

  const [filters, setFilters] = useState({
    search: '',
    status: '',
    eventId: '',
    date: '',
  });
  const [appliedFilters, setAppliedFilters] = useState({
    search: '',
    status: '',
    eventId: '',
    date: '',
  });

  const [selectedBooking, setSelectedBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadEventsList = async () => {
      try {
        const data = await fetchEvents({ page: 1, limit: 50 });
        if (active) {
          setEventOptions(data.events || []);
        }
      } catch {
        // Non-blocking: event dropdown stays empty if events fail to load
      }
    };
    loadEventsList();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const loadBookings = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await fetchAdminBookings({
          ...appliedFilters,
          page: currentPage,
          limit: 10,
        });
        if (active) {
          setBookings(data.bookings || []);
          setTotalPages(data.totalPages ?? 0);
          setTotalBookings(data.totalBookings ?? 0);
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Failed to load reservations.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadBookings();
    return () => {
      active = false;
    };
  }, [appliedFilters, currentPage]);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const handleApplyFilters = (e) => {
    e.preventDefault();
    setCurrentPage(1);
    setAppliedFilters({ ...filters });
  };

  const handleResetFilters = () => {
    const empty = { search: '', status: '', eventId: '', date: '' };
    setFilters(empty);
    setAppliedFilters(empty);
    setCurrentPage(1);
  };

  const hasActiveFilters = Object.values(appliedFilters).some((v) => v !== '');

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Link
            to="/admin"
            className="mb-2 inline-flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-indigo-600"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Admin Dashboard</span>
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Manage Bookings
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Search, filter, and inspect customer ticket reservations across all events.
          </p>
        </div>

        {!loading && (
          <p className="text-sm text-slate-500">
            {totalBookings} {totalBookings === 1 ? 'reservation' : 'reservations'}
          </p>
        )}
      </div>

      <form
        onSubmit={handleApplyFilters}
        className="mb-6 rounded-xl border border-slate-200 bg-white p-4"
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              name="search"
              value={filters.search}
              onChange={handleFilterChange}
              placeholder="Search booking ID, customer, email, or event..."
              aria-label="Search bookings"
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 focus:outline-none"
            />
          </div>

          <select
            name="status"
            value={filters.status}
            onChange={handleFilterChange}
            aria-label="Filter by booking status"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 focus:outline-none"
          >
            <option value="">All statuses</option>
            <option value="confirmed">Confirmed</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <select
            name="eventId"
            value={filters.eventId}
            onChange={handleFilterChange}
            aria-label="Filter by event"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 focus:outline-none"
          >
            <option value="">All events</option>
            {eventOptions.map((ev) => (
              <option key={ev._id} value={ev._id}>
                {ev.title}
              </option>
            ))}
          </select>

          <input
            type="date"
            name="date"
            value={filters.date}
            onChange={handleFilterChange}
            aria-label="Filter by booking date"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 focus:outline-none"
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <X className="h-4 w-4" />
              <span>Clear</span>
            </button>
          )}
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-indigo-700"
          >
            <Filter className="h-4 w-4" />
            <span>Apply Filters</span>
          </button>
        </div>
      </form>

      {error && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {selectedBooking && (
        <div className="mb-6 rounded-xl border border-indigo-200 bg-white p-6">
          <div className="mb-4 flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <p className="font-mono text-xs font-semibold text-indigo-600">
                {selectedBooking.bookingId}
              </p>
              <h2 className="mt-1 text-lg font-semibold text-slate-900">
                Reservation Details
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setSelectedBooking(null)}
              aria-label="Close booking details"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="text-xs font-medium uppercase text-slate-500">Customer</dt>
              <dd className="mt-1 font-medium text-slate-900">
                {selectedBooking.customer?.name || 'Unknown'}
              </dd>
              <dd className="text-xs text-slate-500">
                {selectedBooking.customer?.email || 'N/A'}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase text-slate-500">Event</dt>
              <dd className="mt-1 font-medium text-slate-900">
                {selectedBooking.eventTitle || 'N/A'}
              </dd>
              <dd className="text-xs text-slate-500">
                {formatDate(selectedBooking.eventDate)}
                {selectedBooking.eventVenue ? ` · ${selectedBooking.eventVenue}` : ''}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase text-slate-500">
                Tickets &amp; Pricing
              </dt>
              <dd className="mt-1 font-medium text-slate-900">
                {selectedBooking.quantity} &times; {formatPrice(selectedBooking.unitPrice)}
              </dd>
              <dd className="text-xs font-semibold text-slate-700">
                Total: {formatPrice(selectedBooking.totalAmount)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase text-slate-500">
                Status &amp; Booked On
              </dt>
              <dd className="mt-1 font-medium capitalize text-slate-900">
                {selectedBooking.status}
              </dd>
              <dd className="text-xs text-slate-500">
                {formatTimestamp(selectedBooking.createdAt)}
              </dd>
            </div>
          </dl>
        </div>
      )}

      {loading ? (
        <div className="flex min-h-[260px] items-center justify-center">
          <div className="flex items-center gap-2.5 text-sm font-medium text-slate-600">
            <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
            <span>Loading reservations...</span>
          </div>
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <Ticket className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">
            No reservations found
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {hasActiveFilters
              ? 'Try adjusting or clearing your search and filter criteria.'
              : 'No customer reservations have been created yet.'}
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Booking ID</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Event</th>
                  <th className="px-4 py-3">Event Date</th>
                  <th className="px-4 py-3">Qty</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Booked On</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((booking) => {
                  const isConfirmed = booking.status === 'confirmed';
                  return (
                    <tr key={booking._id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 font-mono text-xs font-semibold text-indigo-600">
                        {booking.bookingId}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-slate-900">
                          {booking.customer?.name || 'Unknown'}
                        </p>
                        <p className="text-xs text-slate-500">
                          {booking.customer?.email || 'N/A'}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 font-medium text-slate-900">
                        {booking.eventTitle || 'N/A'}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {formatDate(booking.eventDate)}
                      </td>
                      <td className="px-4 py-3.5 text-slate-700">{booking.quantity}</td>
                      <td className="px-4 py-3.5 font-medium text-slate-900">
                        {formatPrice(booking.totalAmount)}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {formatTimestamp(booking.createdAt)}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${
                            isConfirmed
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : 'border-slate-200 bg-slate-100 text-slate-600'
                          }`}
                        >
                          {booking.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedBooking(booking)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Inspect</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {bookings.map((booking) => {
              const isConfirmed = booking.status === 'confirmed';
              return (
                <div
                  key={booking._id}
                  className="rounded-xl border border-slate-200 bg-white p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-indigo-600">
                      {booking.bookingId}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${
                        isConfirmed
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-slate-200 bg-slate-100 text-slate-600'
                      }`}
                    >
                      {booking.status}
                    </span>
                  </div>

                  <p className="mt-2 font-semibold text-slate-900">
                    {booking.eventTitle || 'N/A'}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {booking.customer?.name || 'Unknown'} ({booking.customer?.email || 'N/A'})
                  </p>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
                    <span>
                      {booking.quantity} {booking.quantity === 1 ? 'ticket' : 'tickets'} &middot;{' '}
                      <strong className="text-slate-900">
                        {formatPrice(booking.totalAmount)}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedBooking(booking)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Inspect</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-5">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Previous</span>
              </button>

              <span className="text-sm text-slate-600">
                Page {currentPage} of {totalPages}
              </span>

              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span>Next</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

export default ManageBookings;
