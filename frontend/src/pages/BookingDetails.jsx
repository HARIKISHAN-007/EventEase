import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Loader2,
  MapPin,
  Receipt,
  Ticket,
  XCircle,
} from 'lucide-react';
import { cancelBooking, fetchBookingById } from '../services/api';

const formatDate = (dateStr) => {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
};

const formatTimestamp = (dateStr) => {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatPrice = (price) => {
  if (Number(price) === 0) return 'Free';
  return `$${Number(price).toFixed(2)}`;
};

function BookingDetails() {
  const { id } = useParams();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const loadBooking = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchBookingById(id);
      setBooking(data.booking);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load booking details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadBooking();
  }, [loadBooking]);

  const handleCancel = async () => {
    setCancelling(true);
    setError('');
    setSuccessMessage('');
    try {
      const data = await cancelBooking(id);
      setBooking(data.booking);
      setConfirmCancel(false);
      setSuccessMessage('Booking cancelled and tickets restored to event availability.');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to cancel booking.');
      setConfirmCancel(false);
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-600">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
          <span>Loading booking details...</span>
        </div>
      </div>
    );
  }

  if (error && !booking) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <Link
          to="/my-bookings"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to My Bookings</span>
        </Link>

        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      </section>
    );
  }

  const isConfirmed = booking.status === 'confirmed';
  const isEventCompleted = booking.event?.status === 'completed';
  const canCancel = isConfirmed && !isEventCompleted;

  return (
    <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/my-bookings"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to My Bookings</span>
      </Link>

      {successMessage && (
        <div
          role="status"
          className="mb-6 flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <p className="font-mono text-sm font-semibold text-indigo-600">
              {booking.bookingId}
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
              {booking.eventTitle || 'Event Details'}
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Booked on {formatTimestamp(booking.createdAt)}
            </p>
          </div>

          <span
            className={`rounded-full border px-3 py-1 text-xs font-medium capitalize ${
              isConfirmed
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-slate-200 bg-slate-100 text-slate-700'
            }`}
          >
            {booking.status}
          </span>
        </div>

        <dl className="mt-6 grid gap-5 sm:grid-cols-2">
          <div className="flex items-start gap-3">
            <Calendar className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
            <div>
              <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Event Date &amp; Time
              </dt>
              <dd className="mt-0.5 text-sm font-medium text-slate-900">
                {formatDate(booking.eventDate)}
                {booking.event?.startTime ? ` · ${booking.event.startTime}` : ''}
              </dd>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
            <div>
              <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Venue
              </dt>
              <dd className="mt-0.5 text-sm font-medium text-slate-900">
                {booking.eventVenue || 'N/A'}
                {booking.event?.city ? `, ${booking.event.city}` : ''}
              </dd>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Ticket className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
            <div>
              <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Quantity &amp; Price at Booking
              </dt>
              <dd className="mt-0.5 text-sm font-medium text-slate-900">
                {booking.quantity} {booking.quantity === 1 ? 'ticket' : 'tickets'} &times;{' '}
                {formatPrice(booking.unitPrice)}
              </dd>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Receipt className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
            <div>
              <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Total Amount
              </dt>
              <dd className="mt-0.5 text-base font-semibold text-slate-900">
                {formatPrice(booking.totalAmount)}
              </dd>
            </div>
          </div>
        </dl>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-6">
          {booking.event?._id ? (
            <Link
              to={`/events/${booking.event._id}`}
              className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
            >
              View Event Page
            </Link>
          ) : (
            <span />
          )}

          {canCancel &&
            (confirmCancel ? (
              <div className="inline-flex items-center gap-2">
                <button
                  type="button"
                  disabled={cancelling}
                  onClick={handleCancel}
                  className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
                >
                  {cancelling ? 'Cancelling...' : 'Confirm Cancellation'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmCancel(false)}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Keep Booking
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmCancel(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
              >
                <XCircle className="h-4 w-4" />
                <span>Cancel Booking</span>
              </button>
            ))}
        </div>
      </div>
    </section>
  );
}

export default BookingDetails;
